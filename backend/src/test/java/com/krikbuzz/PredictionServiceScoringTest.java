package com.krikbuzz;

import com.krikbuzz.service.PredictionService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PredictionServiceScoringTest {

    @Test
    void scoresExactAdjacentAndMissBucketsCorrectly() {
        // Exact hits -> 10 points
        assertEquals(10, PredictionService.calculatePoints("0-5", 0));
        assertEquals(10, PredictionService.calculatePoints("0-5", 5));
        assertEquals(10, PredictionService.calculatePoints("6-10", 6));
        assertEquals(10, PredictionService.calculatePoints("6-10", 10));
        assertEquals(10, PredictionService.calculatePoints("11+", 11));
        assertEquals(10, PredictionService.calculatePoints("11+", 24));

        // Adjacent hits -> 3 points
        assertEquals(3, PredictionService.calculatePoints("0-5", 8));
        assertEquals(3, PredictionService.calculatePoints("6-10", 3));
        assertEquals(3, PredictionService.calculatePoints("6-10", 15));
        assertEquals(3, PredictionService.calculatePoints("11+", 9));

        // Opposite extremes -> 0 points
        assertEquals(0, PredictionService.calculatePoints("0-5", 14));
        assertEquals(0, PredictionService.calculatePoints("11+", 2));
    }
}
