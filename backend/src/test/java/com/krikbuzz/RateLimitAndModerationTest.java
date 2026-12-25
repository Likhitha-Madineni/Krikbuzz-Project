package com.krikbuzz;

import com.krikbuzz.ai.AiModerationService;
import com.krikbuzz.ai.GeminiClient;
import com.krikbuzz.service.RateLimitService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitAndModerationTest {

    @Test
    void allowsFiveMessagesInTenSecondsAndBlocksSixth() {
        RateLimitService limiter = new RateLimitService(5, 10);
        for (int i = 1; i <= 5; i++) {
            assertTrue(limiter.allow("user:1"), "Message " + i + " should be allowed");
        }
        assertFalse(limiter.allow("user:1"), "6th message inside window must be blocked");
        assertTrue(limiter.allow("user:2"), "Different user has independent limit");
    }

    @Test
    void slowModerationDoesNotLetASixthMessageThrough() throws Exception {
        RateLimitService limiter = new RateLimitService(5, 1);
        for (int i = 0; i < 5; i++) {
            assertTrue(limiter.allow("user:3"));
            Thread.sleep(250);
            limiter.excludeWait("user:3", 1_250);
        }
        assertFalse(limiter.allow("user:3"));
        Thread.sleep(1_050);
        assertTrue(limiter.allow("user:3"), "Allowed again once the window has passed");
    }

    @Test
    void blocksAbusiveTextAndAllowsNormalCricketBanter() {
        GeminiClient unconfigured = new GeminiClient("", "gemini-2.0-flash", 2000, new ObjectMapper());
        AiModerationService mod = new AiModerationService(unconfigured, java.util.List.of());

        assertFalse(mod.evaluate("You are a fucking idiot").allowed());
        assertFalse(mod.evaluate("go die right now").allowed());
        assertTrue(mod.evaluate("What a massive six by Rohit!").allowed());
        assertTrue(mod.evaluate("Come on Bumrah, yorker time!").allowed());

        // Directed abuse is blocked without AI; criticism of the cricket is not
        assertFalse(mod.evaluate("you worthless pig").allowed());
        assertFalse(mod.evaluate("You're such a loser mate").allowed());
        assertTrue(mod.evaluate("That was a pathetic shot from Kohli").allowed());
        assertTrue(mod.evaluate("I hope you win tonight, India!").allowed());
        assertTrue(mod.evaluate("You just know Bumrah will bowl a yorker").allowed());
    }
}
