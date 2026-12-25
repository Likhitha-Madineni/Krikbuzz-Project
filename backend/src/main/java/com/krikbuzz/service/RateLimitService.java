package com.krikbuzz.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedList;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe sliding-window rate limiter per user (default: 5 messages per 10 seconds).
 */
@Service
public class RateLimitService {

    private final int maxMessages;
    private final long windowMs;
    private final ConcurrentHashMap<String, LinkedList<Long>> buckets = new ConcurrentHashMap<>();

    public RateLimitService(
        @Value("${app.chat.max-messages:5}") int maxMessages,
        @Value("${app.chat.window-seconds:10}") long windowSeconds
    ) {
        this.maxMessages = maxMessages;
        this.windowMs = windowSeconds * 1000L;
    }

    public boolean allow(String key) {
        long now = Instant.now().toEpochMilli();
        LinkedList<Long> timestamps = buckets.computeIfAbsent(key, k -> new LinkedList<>());
        synchronized (timestamps) {
            long cutoff = now - windowMs;
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxMessages) {
                return false;
            }
            timestamps.addLast(now);
            return true;
        }
    }

    /**
     * Keeps slow AI moderation from weakening the limit: someone sending messages back to back should still be
     * stopped at the sixth, even if each one spent seconds in moderation. The first second counts as normal time.
     */
    public void excludeWait(String key, long waitedMs) {
        long extra = waitedMs - 1_000L;
        LinkedList<Long> timestamps = buckets.get(key);
        if (extra <= 0 || timestamps == null) {
            return;
        }
        long now = Instant.now().toEpochMilli();
        synchronized (timestamps) {
            timestamps.replaceAll(t -> Math.min(now, t + extra));
        }
    }

    public void reset(String key) {
        buckets.remove(key);
    }
}
