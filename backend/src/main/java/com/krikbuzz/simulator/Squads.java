package com.krikbuzz.simulator;

import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

/** Players the simulator uses for each team, in batting order. Add a team here before simulating its matches. */
final class Squads {

    record Squad(List<String> batters, List<String> bowlers) {}

    private static final Map<String, Squad> BY_TEAM = Map.of(
        "india", new Squad(
            List.of("Rohit Sharma", "Virat Kohli", "Suryakumar Yadav", "Hardik Pandya", "Rishabh Pant", "Ravindra Jadeja",
                "Shubman Gill", "Axar Patel", "Kuldeep Yadav", "Jasprit Bumrah", "Arshdeep Singh"),
            List.of("Jasprit Bumrah", "Arshdeep Singh", "Hardik Pandya", "Kuldeep Yadav", "Ravindra Jadeja")),
        "australia", new Squad(
            List.of("Travis Head", "Mitchell Marsh", "David Warner", "Glenn Maxwell", "Marcus Stoinis", "Tim David",
                "Matthew Wade", "Pat Cummins", "Mitchell Starc", "Adam Zampa", "Josh Hazlewood"),
            List.of("Mitchell Starc", "Pat Cummins", "Josh Hazlewood", "Adam Zampa", "Glenn Maxwell")),
        "england", new Squad(
            List.of("Phil Salt", "Jos Buttler", "Will Jacks", "Harry Brook", "Ben Duckett", "Liam Livingstone",
                "Sam Curran", "Jofra Archer", "Adil Rashid", "Mark Wood", "Reece Topley"),
            List.of("Jofra Archer", "Mark Wood", "Sam Curran", "Adil Rashid", "Reece Topley")),
        "south africa", new Squad(
            List.of("Quinton de Kock", "Reeza Hendricks", "Aiden Markram", "Heinrich Klaasen", "David Miller", "Tristan Stubbs",
                "Marco Jansen", "Keshav Maharaj", "Kagiso Rabada", "Anrich Nortje", "Lungi Ngidi"),
            List.of("Kagiso Rabada", "Marco Jansen", "Anrich Nortje", "Keshav Maharaj", "Lungi Ngidi"))
    );

    private Squads() {}

    static Squad of(String team) {
        Squad squad = BY_TEAM.get(team.trim().toLowerCase());
        if (squad == null) {
            throw new ApiException(HttpStatus.CONFLICT, "SQUAD_UNAVAILABLE",
                "This match can't be simulated: no player list for " + team);
        }
        return squad;
    }

    static void requireBoth(Match match) {
        of(match.getTeamA());
        of(match.getTeamB());
    }
}
