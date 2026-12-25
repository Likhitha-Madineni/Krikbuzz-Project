package com.krikbuzz;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.MatchRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiContractIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private MatchRepository matchRepository;

    @BeforeEach
    void ensureDemoMatch() {
        if (!matchRepository.existsById("demo")) {
            Match m = new Match();
            m.setId("demo");
            m.setTitle("India vs Australia · T20 Live Thriller");
            m.setTeamA("India");
            m.setTeamB("Australia");
            m.setTeamAShort("IND");
            m.setTeamBShort("AUS");
            m.setVenue("Wankhede Stadium, Mumbai");
            m.setFormat("T20");
            m.setTotalOvers(5);
            m.setStatus("LIVE");
            m.setCurrentInnings(1);
            m.setBattingTeam("India");
            m.setBowlingTeam("Australia");
            m.setSimulatorRunning(false);
            matchRepository.save(m);
        }
    }

    @Test
    void healthEndpointReturnsExactOk() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void fullAuthRolePredictionChatModerationAndAskContract() throws Exception {
        // 0. Malformed email is rejected with HTTP 400
        mockMvc.perform(post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Bad Email","email":"user@outlook","password":"Password@123"}
                    """))
            .andExpect(status().isBadRequest());

        // 1. Signup always creates FAN (even if role=ADMIN were injected)
        MvcResult signupRes = mockMvc.perform(post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Test Fan","email":"contract@example.com","password":"Password@123","role":"ADMIN"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value("contract@example.com"))
            .andExpect(jsonPath("$.user.role").value("fan"))
            .andReturn();

        // Duplicate Gmail signup rejected with HTTP 409
        mockMvc.perform(post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Dup Fan","email":"CONTRACT@example.com","password":"Password@123"}
                    """))
            .andExpect(status().isConflict());

        // Fan login works with BCrypt + JWT
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"contract@example.com","password":"Password@123"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());

        String fanToken = objectMapper.readTree(signupRes.getResponse().getContentAsString()).get("token").asText();

        // 2. Login as seeded ADMIN
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"admin@krikbuzz.live","password":"test-only-admin-pw"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.role").value("admin"))
            .andReturn();

        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        // 3. Simulate endpoint enforces ADMIN role strictly
        mockMvc.perform(post("/api/matches/demo/simulate"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/matches/demo/simulate")
                .header("Authorization", "Bearer " + fanToken))
            .andExpect(status().isForbidden());

        // 4. Fan submits valid prediction for over 1 (not started yet)
        mockMvc.perform(post("/api/matches/demo/predictions")
                .header("Authorization", "Bearer " + fanToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"innings":1,"over":1,"bucket":"6-10"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.bucket").value("6-10"));

        // Duplicate prediction rejected with 409
        mockMvc.perform(post("/api/matches/demo/predictions")
                .header("Authorization", "Bearer " + fanToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"innings":1,"over":1,"bucket":"11+"}
                    """))
            .andExpect(status().isConflict());

        // 5. ADMIN simulates 1 ball (4 runs) -> over 1 is now started and locked!
        MvcResult simRes = mockMvc.perform(post("/api/matches/demo/simulate")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"action":"step","runs":4}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.type").value("ball"))
            .andExpect(jsonPath("$.seq").value(greaterThanOrEqualTo(1)))
            .andReturn();

        JsonNode ballJson = objectMapper.readTree(simRes.getResponse().getContentAsString());
        assertEquals(4, ballJson.get("totalRuns").asInt());

        // GET balls?since=0 returns the simulated ball
        mockMvc.perform(get("/api/matches/demo/balls?since=0"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.balls", hasSize(greaterThanOrEqualTo(1))));

        // 6. Chat moderation blocks abuse with HTTP 422
        mockMvc.perform(post("/api/matches/demo/chat")
                .header("Authorization", "Bearer " + fanToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"text":"you are a fucking idiot"}
                    """))
            .andExpect(status().isUnprocessableEntity());

        // 7. Ask the Match returns grounded score and refuses out-of-scope questions
        mockMvc.perform(post("/api/matches/demo/ask")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"question":"What is the current score?"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.answer").isNotEmpty())
            .andExpect(jsonPath("$.grounded").value(true));

        mockMvc.perform(post("/api/matches/demo/ask")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"question":"What is the weather temperature tomorrow?"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.refused").value(true));
    }
}
