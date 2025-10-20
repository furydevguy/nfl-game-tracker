'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface Team {
  id: string;
  uid: string;
  location: string;
  name: string;
  abbreviation: string;
  displayName: string;
  shortDisplayName: string;
  color: string;
  alternateColor: string;
  isActive: boolean;
  logo: string;
}

interface Competitor {
  id: string;
  uid: string;
  type: string;
  order: number;
  homeAway: 'home' | 'away';
  winner: boolean;
  team: Team;
  score: string;
  linescores: {
    value: number;
    displayValue: string;
    period: number;
  }[];
  records: {
    name: string;
    abbreviation?: string;
    type: string;
    summary: string;
  }[];
}

interface Venue {
  id: string;
  fullName: string;
  address: {
    city: string;
    state: string;
    country: string;
  };
  indoor: boolean;
}

interface Status {
  clock: number;
  displayClock: string;
  period: number;
  type: {
    id: string;
    name: string;
    state: string;
    completed: boolean;
    description: string;
    detail: string;
    shortDetail: string;
  };
}

interface Competition {
  id: string;
  uid: string;
  date: string;
  attendance: number;
  venue: Venue;
  competitors: Competitor[];
  status: Status;
  broadcasts: {
    market: string;
    names: string[];
  }[];
  leaders: {
    name: string;
    displayName: string;
    shortDisplayName: string;
    abbreviation: string;
    leaders: {
      displayValue: string;
      value: number;
      athlete: {
        id: string;
        fullName: string;
        displayName: string;
        shortName: string;
        headshot: string;
        jersey: string;
        position: {
          abbreviation: string;
        };
        team: {
          id: string;
        };
        active: boolean;
      };
      team: {
        id: string;
      };
    }[];
  }[];
  headlines: {
    type: string;
    description: string;
    shortLinkText: string;
  }[];
}

interface Game {
  id: string;
  uid: string;
  date: string;
  name: string;
  shortName: string;
  season: {
    year: number;
    type: number;
    slug: string;
  };
  week: {
    number: number;
  };
  competitions: Competition[];
  status: Status;
}

interface GamesResponse {
  leagues: {
    id: string;
    uid: string;
    name: string;
    abbreviation: string;
    slug: string;
    season: {
      year: number;
      startDate: string;
      endDate: string;
      displayName: string;
      type: {
        id: string;
        type: number;
        name: string;
        abbreviation: string;
      };
    };
  }[];
  events: Game[];
}

// Random Game Data Structure
interface RandomGameData {
  id: string;
  homeTeam: {
    name: string;
    abbreviation: string;
    logo: string;
    score: number;
    record: string;
  };
  awayTeam: {
    name: string;
    abbreviation: string;
    logo: string;
    score: number;
    record: string;
  };
  status: {
    quarter: number;
    timeRemaining: string;
    gameState: 'LIVE' | 'FINAL' | 'HALFTIME' | 'PRE_GAME';
  };
  venue: string;
  date: string;
  week: number;
}

export default function Home() {
  const [gamesData, setGamesData] = useState<GamesResponse | null>(null);
  const [randomGames, setRandomGames] = useState<RandomGameData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [selectedRandomGame, setSelectedRandomGame] = useState<RandomGameData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRandomModalOpen, setIsRandomModalOpen] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  // NFL Teams Data
  const nflTeams = [
    { name: 'Buffalo Bills', abbreviation: 'BUF', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/buf.png' },
    { name: 'Miami Dolphins', abbreviation: 'MIA', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/mia.png' },
    { name: 'New England Patriots', abbreviation: 'NE', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/ne.png' },
    { name: 'New York Jets', abbreviation: 'NYJ', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/nyj.png' },
    { name: 'Baltimore Ravens', abbreviation: 'BAL', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/bal.png' },
    { name: 'Cincinnati Bengals', abbreviation: 'CIN', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/cin.png' },
    { name: 'Cleveland Browns', abbreviation: 'CLE', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/cle.png' },
    { name: 'Pittsburgh Steelers', abbreviation: 'PIT', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/pit.png' },
    { name: 'Houston Texans', abbreviation: 'HOU', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/hou.png' },
    { name: 'Indianapolis Colts', abbreviation: 'IND', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/ind.png' },
    { name: 'Jacksonville Jaguars', abbreviation: 'JAX', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/jax.png' },
    { name: 'Tennessee Titans', abbreviation: 'TEN', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/ten.png' },
    { name: 'Denver Broncos', abbreviation: 'DEN', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/den.png' },
    { name: 'Kansas City Chiefs', abbreviation: 'KC', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/kc.png' },
    { name: 'Las Vegas Raiders', abbreviation: 'LV', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/lv.png' },
    { name: 'Los Angeles Chargers', abbreviation: 'LAC', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/lac.png' },
    { name: 'Dallas Cowboys', abbreviation: 'DAL', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/dal.png' },
    { name: 'New York Giants', abbreviation: 'NYG', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/nyg.png' },
    { name: 'Philadelphia Eagles', abbreviation: 'PHI', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/phi.png' },
    { name: 'Washington Commanders', abbreviation: 'WAS', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/wsh.png' },
    { name: 'Chicago Bears', abbreviation: 'CHI', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/chi.png' },
    { name: 'Detroit Lions', abbreviation: 'DET', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/det.png' },
    { name: 'Green Bay Packers', abbreviation: 'GB', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/gb.png' },
    { name: 'Minnesota Vikings', abbreviation: 'MIN', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/min.png' },
    { name: 'Atlanta Falcons', abbreviation: 'ATL', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/atl.png' },
    { name: 'Carolina Panthers', abbreviation: 'CAR', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/car.png' },
    { name: 'New Orleans Saints', abbreviation: 'NO', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/no.png' },
    { name: 'Tampa Bay Buccaneers', abbreviation: 'TB', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/tb.png' },
    { name: 'Arizona Cardinals', abbreviation: 'ARI', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/ari.png' },
    { name: 'Los Angeles Rams', abbreviation: 'LAR', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/lar.png' },
    { name: 'San Francisco 49ers', abbreviation: 'SF', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/sf.png' },
    { name: 'Seattle Seahawks', abbreviation: 'SEA', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/sea.png' }
  ];

  const venues = [
    'Lambeau Field', 'Arrowhead Stadium', 'AT&T Stadium', 'MetLife Stadium', 
    'Lincoln Financial Field', 'FedExField', 'Soldier Field', 'Ford Field',
    'U.S. Bank Stadium', 'Mercedes-Benz Stadium', 'Bank of America Stadium',
    'Caesars Superdome', 'Raymond James Stadium', 'State Farm Stadium',
    'SoFi Stadium', 'Levi\'s Stadium', 'Lumen Field', 'Highmark Stadium',
    'Hard Rock Stadium', 'Gillette Stadium', 'MetLife Stadium', 'M&T Bank Stadium',
    'Paycor Stadium', 'FirstEnergy Stadium', 'Acrisure Stadium', 'NRG Stadium',
    'Lucas Oil Stadium', 'TIAA Bank Field', 'Nissan Stadium', 'Empower Field at Mile High',
    'GEHA Field at Arrowhead Stadium', 'Allegiant Stadium', 'SoFi Stadium'
  ];

  // Generate random game data
  const generateRandomGame = (): RandomGameData => {
    const homeTeam = nflTeams[Math.floor(Math.random() * nflTeams.length)];
    let awayTeam;
    do {
      awayTeam = nflTeams[Math.floor(Math.random() * nflTeams.length)];
    } while (awayTeam.name === homeTeam.name);

    const gameStates: ('LIVE' | 'FINAL' | 'HALFTIME' | 'PRE_GAME')[] = ['LIVE', 'FINAL', 'HALFTIME', 'PRE_GAME'];
    const gameState = gameStates[Math.floor(Math.random() * gameStates.length)];
    
    let quarter = 1;
    let timeRemaining = '15:00';
    
    if (gameState === 'LIVE') {
      quarter = Math.floor(Math.random() * 4) + 1;
      const minutes = Math.floor(Math.random() * 15);
      const seconds = Math.floor(Math.random() * 60);
      timeRemaining = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else if (gameState === 'HALFTIME') {
      quarter = 2;
      timeRemaining = 'HALFTIME';
    } else if (gameState === 'FINAL') {
      quarter = 4;
      timeRemaining = 'FINAL';
    }

    const homeScore = gameState === 'PRE_GAME' ? 0 : Math.floor(Math.random() * 50);
    const awayScore = gameState === 'PRE_GAME' ? 0 : Math.floor(Math.random() * 50);

    const homeRecord = `${Math.floor(Math.random() * 12)}-${Math.floor(Math.random() * 5)}`;
    const awayRecord = `${Math.floor(Math.random() * 12)}-${Math.floor(Math.random() * 5)}`;

    return {
      id: `random-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      homeTeam: {
        name: homeTeam.name,
        abbreviation: homeTeam.abbreviation,
        logo: homeTeam.logo,
        score: homeScore,
        record: homeRecord
      },
      awayTeam: {
        name: awayTeam.name,
        abbreviation: awayTeam.abbreviation,
        logo: awayTeam.logo,
        score: awayScore,
        record: awayRecord
      },
      status: {
        quarter,
        timeRemaining,
        gameState
      },
      venue: venues[Math.floor(Math.random() * venues.length)],
      date: new Date().toISOString(),
      week: Math.floor(Math.random() * 18) + 1
    };
  };

  const generateRandomGames = () => {
    const numGames = Math.floor(Math.random() * 8) + 4; // 4-11 games
    const games: RandomGameData[] = [];
    
    for (let i = 0; i < numGames; i++) {
      games.push(generateRandomGame());
    }
    
    setRandomGames(games);
  };

  const fetchGamesByDate = async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      
      const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '74d9463fafmshc4ebac754a3194cp14260djsn6a4aaac8e56f';
      const RAPIDAPI_HOST = 'nfl-api-data.p.rapidapi.com';
      const day = date.replace(/-/g, '');
      const response = await axios.get(`https://${RAPIDAPI_HOST}/nfl-scoreboard-day?day=${day}`, {headers: {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST
      }});
      setGamesData(response.data);
      
    } catch (err) {
      setError('Failed to fetch games data. Please try again.');
      console.error('Error fetching games:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = event.target.value;
    setSelectedDate(newDate);
    // Clear previous data when date changes
    setGamesData(null);
    setError(null);
  };

  const handleFetchGames = () => {
    fetchGamesByDate(selectedDate);
  };

  // No automatic fetching on mount - user must click button

  const handleGameClick = (game: Game) => {
    setSelectedGame(game);
    setIsModalOpen(true);
  };

  const handleRandomGameClick = (game: RandomGameData) => {
    setSelectedRandomGame(game);
    setIsRandomModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedGame(null);
  };

  const closeRandomModal = () => {
    setIsRandomModalOpen(false);
    setSelectedRandomGame(null);
  };

  const getStatusColor = (status: Status) => {
    const statusType = status.type.name;
    
    switch (statusType) {
      case 'STATUS_IN_PROGRESS':
        return 'text-green-500';
      case 'STATUS_TIMEOUT':
        return 'text-yellow-500';
      case 'STATUS_HALFTIME':
        return 'text-blue-500';
      case 'STATUS_FINAL':
        return 'text-gray-500';
      case 'STATUS_SCHEDULED':
        return 'text-blue-400';
      default:
        return 'text-gray-400';
    }
  };

  const getStatusText = (status: Status) => {
    if (status.type.completed) {
      return status.type.shortDetail || status.type.description;
    }
    
    if (status.displayClock && status.displayClock !== '0:00') {
      return `${status.displayClock} - Q${status.period}`;
    }
    
    return status.type.shortDetail || status.type.description;
  };

  const getRandomGameStatusColor = (gameState: string) => {
    switch (gameState) {
      case 'LIVE':
        return 'text-green-500';
      case 'HALFTIME':
        return 'text-blue-500';
      case 'FINAL':
        return 'text-gray-500';
      case 'PRE_GAME':
        return 'text-blue-400';
      default:
        return 'text-gray-400';
    }
  };

  const getRandomGameStatusText = (game: RandomGameData) => {
    if (game.status.gameState === 'LIVE') {
      return `${game.status.timeRemaining} - Q${game.status.quarter}`;
    }
    return game.status.timeRemaining;
  };

  const handleRefresh = () => {
    fetchGamesByDate(selectedDate);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
            NFL Game Tracker
          </h1>
          <p className="text-xl text-gray-300 mb-8">
            Live NFL games and results
          </p>
          
          {/* Date Picker and Fetch Button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <div className="flex items-center gap-2">
              <label htmlFor="date-picker" className="text-white font-medium">
                Select Date:
              </label>
              <input
                id="date-picker"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleFetchGames}
              disabled={loading}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 text-white font-bold py-3 px-6 rounded-full text-lg transition-all duration-300 transform hover:scale-105 disabled:scale-100 shadow-lg"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Loading Games...</span>
                </div>
              ) : (
                'Get Games'
              )}
            </button>
            <button
              onClick={generateRandomGames}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 px-6 rounded-full text-lg transition-all duration-300 transform hover:scale-105 shadow-lg"
            >
              🎲 Generate Random Games
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-6 py-4 rounded-lg mb-6 text-center">
            {error}
          </div>
        )}

        {/* Games Display */}
        {gamesData && gamesData.events && gamesData.events.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              Games for {new Date(selectedDate).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gamesData.events.map((game) => {
                const competition = game.competitions[0];
                const homeTeam = competition.competitors.find(c => c.homeAway === 'home')?.team;
                const awayTeam = competition.competitors.find(c => c.homeAway === 'away')?.team;
                const homeScore = competition.competitors.find(c => c.homeAway === 'home')?.score;
                const awayScore = competition.competitors.find(c => c.homeAway === 'away')?.score;
                
                return (
                  <div
                    key={game.id}
                    onClick={() => handleGameClick(game)}
                    className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-6 cursor-pointer hover:bg-white/20 transition-all duration-300 transform hover:scale-105"
                  >
                    {/* Game Header */}
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-sm text-gray-300">
                        Week {game.week.number}
                      </span>
                      <span className={`text-sm font-medium ${getStatusColor(competition.status)}`}>
                        {getStatusText(competition.status)}
                      </span>
                    </div>

                    {/* Teams */}
                    <div className="space-y-4">
                      {/* Away Team */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <img
                            src={awayTeam?.logo}
                            alt={awayTeam?.displayName}
                            className="w-8 h-8"
                          />
                          <span className="text-white font-medium">
                            {awayTeam?.abbreviation}
                          </span>
                        </div>
                        <span className="text-white text-xl font-bold">
                          {awayScore}
                        </span>
                      </div>

                      {/* Home Team */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <img
                            src={homeTeam?.logo}
                            alt={homeTeam?.displayName}
                            className="w-8 h-8"
                          />
                          <span className="text-white font-medium">
                            {homeTeam?.abbreviation}
                          </span>
                        </div>
                        <span className="text-white text-xl font-bold">
                          {homeScore}
                        </span>
                      </div>
                    </div>

                    {/* Venue */}
                    <div className="mt-4 pt-4 border-t border-white/20">
                      <p className="text-sm text-gray-300 text-center">
                        {competition.venue.fullName}
                      </p>
                      <p className="text-xs text-gray-400 text-center mt-1">
                        {competition.venue.address.city}, {competition.venue.address.state}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* No Games Message */}
        {gamesData && gamesData.events && gamesData.events.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-gray-300">
              No games found for {new Date(selectedDate).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
        )}

        {/* Random Games Display */}
        {randomGames.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              🎲 Random NFL Games
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {randomGames.map((game) => (
                <div
                  key={game.id}
                  onClick={() => handleRandomGameClick(game)}
                  className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-6 cursor-pointer hover:bg-white/20 transition-all duration-300 transform hover:scale-105"
                >
                  {/* Game Header */}
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-gray-300">
                      Week {game.week}
                    </span>
                    <span className={`text-sm font-medium ${getRandomGameStatusColor(game.status.gameState)}`}>
                      {getRandomGameStatusText(game)}
                    </span>
                  </div>

                  {/* Teams */}
                  <div className="space-y-4">
                    {/* Away Team */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <img
                          src={game.awayTeam.logo}
                          alt={game.awayTeam.name}
                          className="w-8 h-8"
                        />
                        <span className="text-white font-medium">
                          {game.awayTeam.abbreviation}
                        </span>
                      </div>
                      <span className="text-white text-xl font-bold">
                        {game.awayTeam.score}
                      </span>
                    </div>

                    {/* Home Team */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <img
                          src={game.homeTeam.logo}
                          alt={game.homeTeam.name}
                          className="w-8 h-8"
                        />
                        <span className="text-white font-medium">
                          {game.homeTeam.abbreviation}
                        </span>
                      </div>
                      <span className="text-white text-xl font-bold">
                        {game.homeTeam.score}
                      </span>
                    </div>
                  </div>

                  {/* Venue */}
                  <div className="mt-4 pt-4 border-t border-white/20">
                    <p className="text-sm text-gray-300 text-center">
                      {game.venue}
                    </p>
                    <p className="text-xs text-gray-400 text-center mt-1">
                      {new Date(game.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Game Details Modal */}
        {isModalOpen && selectedGame && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-3xl max-w-5xl w-full max-h-[95vh] overflow-y-auto shadow-2xl border border-white/10 animate-slideUp">
              <div className="p-8">
                {/* Modal Header */}
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-2xl">🏈</span>
                      </div>
                      <div>
                        <h3 className="text-3xl font-bold text-white">
                          Game Details
                        </h3>
                        <p className="text-gray-400 text-sm">Live NFL Action</p>
                      </div>
                    </div>
                    {/* refresh button */}
                    <button
                      onClick={handleRefresh}
                      className="text-gray-400 hover:text-white text-2xl hover:rotate-180 transition-all duration-500 bg-white/5 p-2 rounded-full hover:bg-white/10"
                      title="Refresh Game Data"
                    >
                      🔄
                    </button>
                  </div>
                  
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-white text-3xl hover:scale-110 transition-all duration-200 bg-white/5 p-2 rounded-full hover:bg-red-500/20"
                  >
                    ✕
                  </button>
                </div>

                {(() => {
                  const competition = selectedGame.competitions[0];
                  const homeTeam = competition.competitors.find(c => c.homeAway === 'home');
                  const awayTeam = competition.competitors.find(c => c.homeAway === 'away');
                  
                  return (
                    <div className="space-y-6">
                      {/* Game Info */}
                      <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl p-6 border border-white/10">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                            <span className="text-xl">📅</span>
                          </div>
                          <h4 className="text-xl font-bold text-white">Game Information</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                            <span className="text-2xl">📅</span>
                            <div>
                              <span className="text-gray-400 text-sm block">Date & Time</span>
                              <span className="text-white font-medium">
                                {new Date(competition.date).toLocaleDateString('en-US', {
                                  weekday: 'long',
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                            <span className="text-2xl">🏟️</span>
                            <div>
                              <span className="text-gray-400 text-sm block">Venue</span>
                              <span className="text-white font-medium">{competition.venue.fullName}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                            <span className="text-2xl">👥</span>
                            <div>
                              <span className="text-gray-400 text-sm block">Attendance</span>
                              <span className="text-white font-medium">{competition.attendance?.toLocaleString()}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                            <span className="text-2xl">📺</span>
                            <div>
                              <span className="text-gray-400 text-sm block">Broadcast</span>
                              <span className="text-white font-medium">
                                {competition.broadcasts.map(b => b.names.join('/')).join(', ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Teams and Scores */}
                      <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-2xl p-6 border border-white/10">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                            <span className="text-xl">⚔️</span>
                          </div>
                          <h4 className="text-xl font-bold text-white">Teams & Scores</h4>
                        </div>
                        
                        {/* VS Divider */}
                        <div className="flex items-center justify-center mb-6">
                          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                          <div className="mx-4 px-4 py-2 bg-gradient-to-r from-red-500 to-blue-500 rounded-full">
                            <span className="text-white font-bold text-lg">VS</span>
                          </div>
                          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                        </div>

                        <div className="space-y-6">
                          {/* Away Team */}
                          <div className={`flex items-center justify-between p-6 rounded-2xl transition-all duration-300 ${
                            awayTeam?.winner 
                              ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30' 
                              : 'bg-white/5 border border-white/10'
                          }`}>
                            <div className="flex items-center space-x-4">
                              <div className="relative">
                                <img
                                  src={awayTeam?.team.logo}
                                  alt={awayTeam?.team.displayName}
                                  className="w-16 h-16 rounded-full border-2 border-white/20"
                                />
                                {awayTeam?.winner && (
                                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs">👑</span>
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-2xl">🚩</span>
                                  <p className="text-white font-bold text-lg">{awayTeam?.team.displayName}</p>
                                </div>
                                <p className="text-gray-400 text-sm">
                                  📊 {awayTeam?.records.find(r => r.type === 'total')?.summary}
                                </p>
                                <p className="text-gray-500 text-xs">
                                  🏃‍♂️ Away Team
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-5xl font-bold text-white mb-2">{awayTeam?.score}</p>
                              {awayTeam?.winner && (
                                <div className="flex items-center gap-1">
                                  <span className="text-green-400 text-sm font-bold">🏆 WINNER</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Home Team */}
                          <div className={`flex items-center justify-between p-6 rounded-2xl transition-all duration-300 ${
                            homeTeam?.winner 
                              ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30' 
                              : 'bg-white/5 border border-white/10'
                          }`}>
                            <div className="flex items-center space-x-4">
                              <div className="relative">
                                <img
                                  src={homeTeam?.team.logo}
                                  alt={homeTeam?.team.displayName}
                                  className="w-16 h-16 rounded-full border-2 border-white/20"
                                />
                                {homeTeam?.winner && (
                                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                    <span className="text-white text-xs">👑</span>
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-2xl">🏠</span>
                                  <p className="text-white font-bold text-lg">{homeTeam?.team.displayName}</p>
                                </div>
                                <p className="text-gray-400 text-sm">
                                  📊 {homeTeam?.records.find(r => r.type === 'total')?.summary}
                                </p>
                                <p className="text-gray-500 text-xs">
                                  🏠 Home Team
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-5xl font-bold text-white mb-2">{homeTeam?.score}</p>
                              {homeTeam?.winner && (
                                <div className="flex items-center gap-1">
                                  <span className="text-green-400 text-sm font-bold">🏆 WINNER</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Game Leaders */}
                      {competition.leaders && competition.leaders.length > 0 && (
                        <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-2xl p-6 border border-white/10">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-gradient-to-r from-yellow-500 to-orange-600 rounded-full flex items-center justify-center">
                              <span className="text-xl">⭐</span>
                            </div>
                            <h4 className="text-xl font-bold text-white">Game Leaders</h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {competition.leaders.map((leader, index) => (
                              <div key={index} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300">
                                <div className="flex items-center gap-2 mb-4">
                                  <span className="text-2xl">
                                    {leader.displayName.includes('Passing') ? '🏈' : 
                                     leader.displayName.includes('Rushing') ? '🏃‍♂️' : 
                                     leader.displayName.includes('Receiving') ? '🤲' : '⭐'}
                                  </span>
                                  <h5 className="text-white font-bold text-lg">{leader.displayName}</h5>
                                </div>
                                {leader.leaders.map((player, playerIndex) => (
                                  <div key={playerIndex} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg mb-2">
                                    <div className="relative">
                                      <img
                                        src={player.athlete.headshot}
                                        alt={player.athlete.displayName}
                                        className="w-12 h-12 rounded-full border-2 border-white/20"
                                      />
                                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">{playerIndex + 1}</span>
                                      </div>
                                    </div>
                                    <div className="flex-1">
                                      <p className="text-white font-bold text-sm">
                                        {player.athlete.displayName}
                                      </p>
                                      <p className="text-gray-400 text-xs">
                                        #{player.athlete.jersey} • {player.athlete.position.abbreviation}
                                      </p>
                                      <p className="text-yellow-400 text-sm font-bold">
                                        {player.displayValue}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Headlines */}
                      {competition.headlines && competition.headlines.length > 0 && (
                        <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-2xl p-6 border border-white/10">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
                              <span className="text-xl">📰</span>
                            </div>
                            <h4 className="text-xl font-bold text-white">Game Recap</h4>
                          </div>
                          {competition.headlines.map((headline, index) => (
                            <div key={index} className="mb-6 p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-all duration-300">
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                  <span className="text-white text-sm">📝</span>
                                </div>
                                <div className="flex-1">
                                  <h5 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
                                    <span className="text-yellow-400">🔥</span>
                                    {headline.shortLinkText}
                                  </h5>
                                  <p className="text-gray-300 leading-relaxed">{headline.description}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Raw Data Section */}
                      {gamesData && (
                        <div className="bg-gradient-to-r from-gray-500/10 to-slate-500/10 rounded-2xl p-6 border border-white/10">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-gradient-to-r from-gray-500 to-slate-600 rounded-full flex items-center justify-center">
                              <span className="text-xl">🔧</span>
                            </div>
                            <h4 className="text-xl font-bold text-white">Developer Tools</h4>
                          </div>
                          <button
                            onClick={() => setShowRaw((prev) => !prev)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-all duration-300 border border-white/20 hover:border-white/30"
                            type="button"
                          >
                            <span className="text-lg">{showRaw ? '👁️‍🗨️' : '👁️'}</span>
                            <span className="font-medium">
                              {showRaw ? 'Hide Raw Data' : 'Show Raw Data'}
                            </span>
                          </button>
                          {showRaw && (
                            <div className="mt-4 p-4 bg-black/80 rounded-xl border border-white/10">
                              <div className="flex items-center gap-2 mb-3">
                                <span className="text-green-400">💻</span>
                                <span className="text-green-400 font-medium text-sm">API Response Data</span>
                              </div>
                              <pre className="overflow-x-auto text-green-300 text-xs max-h-96 leading-relaxed">
                                {JSON.stringify(gamesData, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                        
                      
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Random Game Details Modal */}
        {isRandomModalOpen && selectedRandomGame && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 rounded-3xl max-w-5xl w-full max-h-[95vh] overflow-y-auto shadow-2xl border border-white/10 animate-slideUp">
              <div className="p-8">
                {/* Modal Header */}
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                        <span className="text-2xl">🎲</span>
                      </div>
                      <div>
                        <h3 className="text-3xl font-bold text-white">
                         Game Details
                        </h3>
                        <p className="text-gray-400 text-sm">Simulated NFL Action</p>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={closeRandomModal}
                    className="text-gray-400 hover:text-white text-3xl hover:scale-110 transition-all duration-200 bg-white/5 p-2 rounded-full hover:bg-red-500/20"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Game Info */}
                  <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full flex items-center justify-center">
                        <span className="text-xl">🎲</span>
                      </div>
                      <h4 className="text-xl font-bold text-white">Game Information</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                        <span className="text-2xl">📅</span>
                        <div>
                          <span className="text-gray-400 text-sm block">Date & Time</span>
                          <span className="text-white font-medium">
                            {new Date(selectedRandomGame.date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                        <span className="text-2xl">🏟️</span>
                        <div>
                          <span className="text-gray-400 text-sm block">Venue</span>
                          <span className="text-white font-medium">{selectedRandomGame.venue}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                        <span className="text-2xl">📊</span>
                        <div>
                          <span className="text-gray-400 text-sm block">Week</span>
                          <span className="text-white font-medium">{selectedRandomGame.week}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                        <span className="text-2xl">⚡</span>
                        <div>
                          <span className="text-gray-400 text-sm block">Status</span>
                          <span className={`font-medium ${getRandomGameStatusColor(selectedRandomGame.status.gameState)}`}>
                            {selectedRandomGame.status.gameState}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Teams and Scores */}
                  <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-xl">⚔️</span>
                      </div>
                      <h4 className="text-xl font-bold text-white">Teams & Scores</h4>
                    </div>
                    
                    {/* VS Divider */}
                    <div className="flex items-center justify-center mb-6">
                      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                      <div className="mx-4 px-4 py-2 bg-gradient-to-r from-red-500 to-blue-500 rounded-full">
                        <span className="text-white font-bold text-lg">VS</span>
                      </div>
                      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                    </div>

                    <div className="space-y-6">
                      {/* Away Team */}
                      <div className={`flex items-center justify-between p-6 rounded-2xl transition-all duration-300 ${
                        selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.awayTeam.score > selectedRandomGame.homeTeam.score
                          ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30' 
                          : 'bg-white/5 border border-white/10'
                      }`}>
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <img
                              src={selectedRandomGame.awayTeam.logo}
                              alt={selectedRandomGame.awayTeam.name}
                              className="w-16 h-16 rounded-full border-2 border-white/20"
                            />
                            {selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.awayTeam.score > selectedRandomGame.homeTeam.score && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-xs">👑</span>
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">🚩</span>
                              <p className="text-white font-bold text-lg">{selectedRandomGame.awayTeam.name}</p>
                            </div>
                            <p className="text-gray-400 text-sm">
                              📊 Record: {selectedRandomGame.awayTeam.record}
                            </p>
                            <p className="text-gray-500 text-xs">
                              🏃‍♂️ Away Team
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-5xl font-bold text-white mb-2">{selectedRandomGame.awayTeam.score}</p>
                          {selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.awayTeam.score > selectedRandomGame.homeTeam.score && (
                            <div className="flex items-center gap-1">
                              <span className="text-green-400 text-sm font-bold">🏆 WINNER</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Home Team */}
                      <div className={`flex items-center justify-between p-6 rounded-2xl transition-all duration-300 ${
                        selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.homeTeam.score > selectedRandomGame.awayTeam.score
                          ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30' 
                          : 'bg-white/5 border border-white/10'
                      }`}>
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <img
                              src={selectedRandomGame.homeTeam.logo}
                              alt={selectedRandomGame.homeTeam.name}
                              className="w-16 h-16 rounded-full border-2 border-white/20"
                            />
                            {selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.homeTeam.score > selectedRandomGame.awayTeam.score && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-xs">👑</span>
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">🏠</span>
                              <p className="text-white font-bold text-lg">{selectedRandomGame.homeTeam.name}</p>
                            </div>
                            <p className="text-gray-400 text-sm">
                              📊 Record: {selectedRandomGame.homeTeam.record}
                            </p>
                            <p className="text-gray-500 text-xs">
                              🏠 Home Team
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-5xl font-bold text-white mb-2">{selectedRandomGame.homeTeam.score}</p>
                          {selectedRandomGame.status.gameState === 'FINAL' && selectedRandomGame.homeTeam.score > selectedRandomGame.awayTeam.score && (
                            <div className="flex items-center gap-1">
                              <span className="text-green-400 text-sm font-bold">🏆 WINNER</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Game Status Details */}
                  <div className="bg-white/5 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-white mb-3">Game Status</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">State:</span>
                        <span className={`ml-2 font-medium ${getRandomGameStatusColor(selectedRandomGame.status.gameState)}`}>
                          {selectedRandomGame.status.gameState}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Quarter:</span>
                        <span className="text-white ml-2">Q{selectedRandomGame.status.quarter}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Time:</span>
                        <span className="text-white ml-2">{selectedRandomGame.status.timeRemaining}</span>
                      </div>
                    </div>
                  </div>

                  {/* Fun Facts */}
                  <div className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-xl">🎲</span>
                      </div>
                      <h4 className="text-xl font-bold text-white">Random Game Facts</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl">
                        <span className="text-2xl">🎮</span>
                        <div>
                          <p className="text-white font-bold text-sm mb-1">Simulated Game</p>
                          <p className="text-gray-300 text-xs">This is a randomly generated NFL game simulation</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl">
                        <span className="text-2xl">🤖</span>
                        <div>
                          <p className="text-white font-bold text-sm mb-1">AI Generated</p>
                          <p className="text-gray-300 text-xs">Team matchups and scores are computer-generated</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl">
                        <span className="text-2xl">🔄</span>
                        <div>
                          <p className="text-white font-bold text-sm mb-1">Generate New</p>
                          <p className="text-gray-300 text-xs">Click "Generate Random Games" to create new matchups</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl">
                        <span className="text-2xl">🧠</span>
                        <div>
                          <p className="text-white font-bold text-sm mb-1">Test Knowledge</p>
                          <p className="text-gray-300 text-xs">Perfect for testing your NFL knowledge with unknown games!</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
}