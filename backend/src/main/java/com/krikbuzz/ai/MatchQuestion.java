package com.krikbuzz.ai;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Core questions whose answer is a plain fact in the match records.
 * Patterns cover the whole question on purpose: "who is bowling" matches, while
 * "who is bowling best against Head" is left to the AI with the same verified facts.
 */
enum MatchQuestion {
    LAST_OVER_BOWLER("who( is| was| has)? (bowled|bowling|bowl|the bowler)( of| in| for)?( the)? (last|previous) over|(last|previous) over bowler"),
    CURRENT_BOWLER("who is( the)?( current)? (bowling|bowler)|who is bowling( the)? (this|current) over|(the )?current bowler|bowler"),
    NON_STRIKER("who is( the| at the)?( current)? (non striker|nonstriker|other end|non strikers end)|(the )?non ?striker"),
    STRIKER("who is( the)?( current)?( on)? (strike|striker)|who is( currently)? facing|(the )?(current )?striker"),
    BATTING("who (is|are)( the)?( current)? (batting|batters?|batsm[ae]n|at the crease)|(the )?current (batters?|batsm[ae]n)"),
    TOP_SCORER("who is( the)?( current)? (top|highest|leading) (run )?scorer|(the )?top scorer|who has( scored)?( the)? most runs"),
    SCORE("(what is )?(the )?(current |live |latest )?score"),
    WICKETS("how many wickets( have| has| are)?( been)?( fallen| fell| down| gone| lost)?"),
    RUN_RATE("(what is )?(the )?(current )?(run rate|crr)");

    private static final String LEAD_IN = "(hey |hi |hello |ok |so |and |please |tell me |can you tell me )*";
    private static final String TAIL = "( right now| now| currently| at the moment| so far| today| in this match| please)*";

    private final Pattern pattern;

    MatchQuestion(String regex) {
        this.pattern = Pattern.compile(LEAD_IN + "(" + regex + ")" + TAIL);
    }

    /** The matching question, or null if it is not one of these. */
    static MatchQuestion detect(String question) {
        String text = question.toLowerCase(Locale.ROOT)
            .replaceAll("['’]s\\b", " is")
            .replace('-', ' ')
            .replaceAll("[^a-z0-9 ]", "")
            .replaceAll("\\b(who|what)s\\b", "$1 is")
            .replaceAll("\\bis (currently|now) ", "is ")
            .replaceAll("\\s+", " ")
            .trim();
        for (MatchQuestion candidate : values()) {
            if (candidate.pattern.matcher(text).matches()) {
                return candidate;
            }
        }
        return null;
    }
}
