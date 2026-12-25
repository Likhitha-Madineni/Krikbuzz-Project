package com.krikbuzz.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lightweight Google Gemini REST client using Spring's built-in RestClient.
 * Never throws unhandled exceptions — returns Optional.empty() if no key, cooling down after 429,
 * or on API failure, so callers degrade gracefully without breaking the live cricket feed.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    private static final int CONNECT_TIMEOUT_MS = 2_000;
    // Only start another attempt if this much time or less has gone by, so a fan is not left waiting
    private static final long RETRY_WINDOW_MS = 3_000;

    private final String apiKey;
    private final String model;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    // Gemini quotas are per model, so one exhausted model must not pause the others
    private final Map<String, Long> cooldownUntilMs = new ConcurrentHashMap<>();

    /** One message of a conversation. Role is "user" or "model". */
    public record Turn(String role, String text) {}

    public GeminiClient(
        @Value("${app.gemini.api-key:}") String apiKey,
        @Value("${app.gemini.model:gemini-3.8-flash}") String model,
        @Value("${app.gemini.timeout-ms:8000}") int timeoutMs,
        ObjectMapper objectMapper
    ) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? "gemini-3.8-flash" : model.trim();
        this.objectMapper = objectMapper;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Math.min(CONNECT_TIMEOUT_MS, timeoutMs));
        factory.setReadTimeout(timeoutMs);

        this.restClient = RestClient.builder()
            .baseUrl("https://generativelanguage.googleapis.com")
            .requestFactory(factory)
            .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public Optional<String> generate(String systemInstruction, String userPrompt, double temperature, int maxOutputTokens) {
        return generateChat(List.of(model), systemInstruction, List.of(new Turn("user", userPrompt)), temperature, maxOutputTokens);
    }

    /** Tries each model in order, moving on only when one is out of quota, overloaded, or fails quickly. */
    public Optional<String> generateChat(
        List<String> models, String systemInstruction, List<Turn> turns, double temperature, int maxOutputTokens
    ) {
        if (!isConfigured()) {
            return Optional.empty();
        }
        long startedAt = System.currentTimeMillis();
        for (String candidate : models) {
            if (System.currentTimeMillis() < cooldownUntilMs.getOrDefault(candidate, 0L)) {
                continue;
            }
            try {
                return call(candidate, systemInstruction, turns, temperature, maxOutputTokens);
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                if (status != 429 && status != 404 && status != 503) {
                    log.warn("Gemini model {} failed with HTTP {} (falling back safely)", candidate, status);
                    return Optional.empty();
                }
                cooldownUntilMs.put(candidate, System.currentTimeMillis() + 60_000L);
                log.warn("Gemini model {} unavailable (HTTP {}); pausing it for 60s.", candidate, status);
            } catch (Exception ex) {
                log.warn("Gemini API call failed (falling back safely): {}", ex.getMessage());
                if (System.currentTimeMillis() - startedAt > RETRY_WINDOW_MS) {
                    return Optional.empty();
                }
            }
        }
        return Optional.empty();
    }

    private Optional<String> call(
        String modelName, String systemInstruction, List<Turn> turns, double temperature, int maxOutputTokens
    ) throws Exception {
        List<Map<String, Object>> contents = new ArrayList<>();
        for (Turn turn : turns) {
            contents.add(Map.of("role", turn.role(), "parts", List.of(Map.of("text", turn.text()))));
        }
        Map<String, Object> body = Map.of(
            "system_instruction", Map.of(
                "parts", List.of(Map.of("text", systemInstruction))
            ),
            "contents", contents,
            "generationConfig", Map.of(
                "temperature", temperature,
                "maxOutputTokens", maxOutputTokens
            )
        );

        String responseBody = restClient.post()
            .uri("/v1beta/models/{model}:generateContent", modelName)
            .header("x-goog-api-key", apiKey)
            .contentType(MediaType.APPLICATION_JSON)
            .body(body)
            .retrieve()
            .body(String.class);

        if (responseBody == null || responseBody.isBlank()) {
            return Optional.empty();
        }

        JsonNode root = objectMapper.readTree(responseBody);
        JsonNode candidates = root.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            return Optional.empty();
        }
        JsonNode parts = candidates.get(0).path("content").path("parts");
        if (!parts.isArray() || parts.isEmpty()) {
            return Optional.empty();
        }
        // A reply can be split across several parts; skip any that hold the model's reasoning
        StringBuilder joined = new StringBuilder();
        for (JsonNode part : parts) {
            if (!part.path("thought").asBoolean(false)) {
                joined.append(part.path("text").asText(""));
            }
        }
        String text = joined.toString().trim();
        return text.isEmpty() ? Optional.empty() : Optional.of(text);
    }
}
