package com.krikbuzz.ai;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class MatchQuestionTest {

    @ParameterizedTest
    @CsvSource({
        "Who is bowling?, CURRENT_BOWLER", "who is bowling, CURRENT_BOWLER", "Who's bowling right now?, CURRENT_BOWLER",
        "whos bowling, CURRENT_BOWLER", "Who is the current bowler?, CURRENT_BOWLER", "Who is currently bowling?, CURRENT_BOWLER",
        "Who is batting?, BATTING", "Who are the current batsmen?, BATTING",
        "Who is on strike?, STRIKER", "Who is the striker?, STRIKER",
        "Who is the non-striker?, NON_STRIKER", "who is the non striker, NON_STRIKER",
        "Who is the top scorer?, TOP_SCORER", "What is the current score?, SCORE", "score, SCORE",
        "How many wickets have fallen?, WICKETS", "What is the current run rate?, RUN_RATE",
        "Who bowled the last over?, LAST_OVER_BOWLER", "who bowled previous over, LAST_OVER_BOWLER"
    })
    void recognisesCoreQuestions(String question, MatchQuestion expected) {
        assertEquals(expected, MatchQuestion.detect(question));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "What is Virat Kohli's highest ODI score?", "Who is the best bowler?", "Who will win?", "hello",
        "How many wickets has Pat Cummins taken?", "What is the required run rate?", "Who is bowling tomorrow?",
        "What is his strike rate?"
    })
    void leavesOtherQuestionsToTheNormalFlow(String question) {
        assertNull(MatchQuestion.detect(question));
    }
}
