const axios = require("axios");

exports.handler = async () => {
  try {
    const url = `https://api.the-odds-api.com/v4/sports/upcoming/odds/?regions=us&markets=h2h&oddsFormat=american&apiKey=${process.env.ODDS_API_KEY}`;
    const { data } = await axios.get(url, { timeout: 12000 });

    // Light filter + cap
    const trimmed = (data || []).slice(0, 20).map(g => ({
      id: g.id,
      sport: g.sport_key,
      sport_title: g.sport_title,
      commence_time: g.commence_time,
      home_team: g.home_team,
      away_team: g.away_team,
      bookmakers: g.bookmakers?.slice(0,1) || []
    }));

    return { statusCode: 200, body: JSON.stringify(trimmed) };
  } catch (e) {
    return { statusCode: 200, body: JSON.stringify([]) };
  }
};