import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pymongo import MongoClient
from pydantic import BaseModel, Field
from typing import List, Dict, Optional

# --- Application Setup ---
load_dotenv()
app = FastAPI(
    title="NBA Player Analytics API",
    description="An API for player prop bet hit rates and defense vs. position analysis.",
    version="1.0.0",
)

# --- CORS Configuration ---
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- MongoDB Connection ---
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
DB_NAME = os.getenv("DB_NAME", "nba_data")
client = MongoClient(MONGO_URI)
db = client[DB_NAME]

# --- Pydantic Models (Data Schemas) ---
class GameData(BaseModel):
    game_date: str
    opponent_team_abbreviation: Optional[str]
    stat_value: Optional[float]
    hit: bool

class PlayerHitRate(BaseModel):
    player_name: str
    stat_type: str
    threshold: float
    games_played: int
    games_exceeded: int
    hit_rate: float = Field(..., description="The percentage of games the player exceeded the threshold.")
    games_data: List[GameData]

class DvPRanking(BaseModel):
    team_name: str
    position: str
    stat_type: str
    rank: int
    value: float

class HitRateRequest(BaseModel):
    player_name: str
    stat_type: str
    threshold: float
    games_back: int = 10

class DvpRequest(BaseModel):
    stat: str
    season: str
    position: str

class StreakingPlayerDisplay(BaseModel):
    player_name: str
    prop_string: str # e.g., "25+ POINTS"
    hit_rate_string: str # e.g., "10/L10 GAMES"
    player_id: int
    team_abbreviation: Optional[str] = None # Assuming team info is available in player doc

# --- Helper Functions ---
def _calculate_hit_rate(player_id: int, stat_type_raw: str, threshold: float, games_back: int) -> Dict:
    stats_collection = db["stats"]
    players_collection = db["players"]

    player_doc = players_collection.find_one({"id": player_id})
    player_name = "Unknown Player"
    if player_doc:
        player_name = player_doc.get("full_name", f"{player_doc.get('first_name', '')} {player_doc.get('last_name', '')}".strip())

    stat_types = [s.strip().lower() for s in stat_type_raw.split('+')]
    stat_mapping = {"points": "pts", "rebounds": "reb", "assists": "ast"}
    db_stat_types = [stat_mapping.get(s, s) for s in stat_types if stat_mapping.get(s, s) in ["pts", "reb", "ast"]]

    if not db_stat_types:
        raise ValueError("Invalid or unrecognized stat type provided.")

    match_conditions = [{s_type: {"$exists": True, "$ne": None}} for s_type in db_stat_types]
    sum_expression = {"$add": [f"${s_type}" for s_type in db_stat_types]} if len(db_stat_types) > 1 else f"${db_stat_types[0]}"

    pipeline = [
        {"$match": {"player.id": player_id, "$and": match_conditions}},
        {"$lookup": {"from": "games", "localField": "game.id", "foreignField": "id", "as": "game_details"}},
        {"$unwind": "$game_details"},
        {"$sort": {"game_details.date": -1}},
        {"$limit": games_back},
        {"$project": {
            "_id": 0,
            "game_date": "$game_details.date",
            "home_team_id": "$game_details.home_team_id",
            "visitor_team_id": "$game_details.visitor_team_id",
            "player_team_id": "$team.id",
            "stat_value": sum_expression,
            "hit": {"$gte": [sum_expression, threshold]}
        }},
        {"$lookup": {"from": "teams", "localField": "home_team_id", "foreignField": "id", "as": "home_team_details"}},
        {"$unwind": {"path": "$home_team_details", "preserveNullAndEmptyArrays": True}},
        {"$lookup": {"from": "teams", "localField": "visitor_team_id", "foreignField": "id", "as": "visitor_team_details"}},
        {"$unwind": {"path": "$visitor_team_details", "preserveNullAndEmptyArrays": True}},
        {"$addFields": {
            "opponent_team_abbreviation": {
                "$cond": [
                    {"$eq": ["$player_team_id", "$home_team_id"]},
                    {"$ifNull": ["$visitor_team_details.abbreviation", {"$ifNull": ["$visitor_team_details.full_name", "N/A"]}]},
                    {"$ifNull": ["$home_team_details.abbreviation", {"$ifNull": ["$home_team_details.full_name", "N/A"]}]}
                ]
            }
        }},
        {"$group": {
            "_id": None,
            "games_played": {"$sum": 1},
            "games_exceeded": {"$sum": {"$cond": ["$hit", 1, 0]}},
            "games_data": {"$push": {
                "game_date": "$game_date",
                "opponent_team_abbreviation": "$opponent_team_abbreviation",
                "stat_value": "$stat_value",
                "hit": "$hit"
            }}
        }},
    ]
    result = list(stats_collection.aggregate(pipeline))

    if not result:
        return {"player_name": player_name, "stat_type": stat_type_raw, "threshold": threshold, "games_played": 0, "games_exceeded": 0, "hit_rate": 0.0, "games_data": []}

    data = result[0]
    games_played = data.get("games_played", 0)
    games_exceeded = data.get("games_exceeded", 0)
    hit_rate = (games_exceeded / games_played) * 100 if games_played > 0 else 0

    return {
        "player_name": player_name,
        "stat_type": stat_type_raw,
        "threshold": threshold,
        "games_played": games_played,
        "games_exceeded": games_exceeded,
        "hit_rate": round(hit_rate, 2),
        "games_data": sorted(data.get("games_data", []), key=lambda x: x["game_date"], reverse=True)
    }

def _calculate_hit_rate_for_streak(
    player_id: int, stat_types: List[str], threshold: float, games_back: int
) -> Optional[Dict]:
    """
    Calculates hit rate for a player for a list of stat types (summed).
    Returns None if player has no data for the stat type.
    """
    stats_collection = db["stats"]

    # Build the match condition for each stat type
    match_conditions = []
    for s_type in stat_types:
        match_conditions.append({s_type: {"$exists": True, "$ne": None}})

    # Create a project stage to sum the stat types
    project_sum_stats = {} # Do not include _id here
    if len(stat_types) > 1:
        project_sum_stats["combined_stat_value"] = {"$add": [f"${s_type}" for s_type in stat_types]}
    else:
        project_sum_stats["combined_stat_value"] = f"${stat_types[0]}"

    # Add game.id for lookup later
    project_sum_stats["game_id"] = "$game.id"
    project_sum_stats["player_team_id"] = "$team.id"

    pipeline = [
        {"$match": {"player.id": player_id, "$and": match_conditions}},
        {"$lookup": {
            "from": "games",
            "localField": "game.id",
            "foreignField": "id",
            "as": "game_details"
        }},
        {"$unwind": "$game_details"},
        {"$sort": {"game_details.date": -1}},
        {"$limit": games_back},
        {"$project": project_sum_stats},
        # Group to calculate hit rate
        {"$group": {
            "_id": None,
            "games_played": {"$sum": 1},
            "games_exceeded": {
                "$sum": {"$cond": [{"$gte": ["$combined_stat_value", threshold]}, 1, 0]}
            },
        }},
        {"$project": {
            "_id": 0,
            "games_played": 1,
            "games_exceeded": 1,
        }},
    ]

    result = list(stats_collection.aggregate(pipeline))

    if not result:
        return None

    data = result[0]
    games_played_count = data["games_played"]
    games_exceeded_count = data["games_exceeded"]
    hit_rate = round((games_exceeded_count / games_played_count) * 100, 2) if games_played_count > 0 else 0

    return {
        "games_played": games_played_count,
        "games_exceeded": games_exceeded_count,
        "hit_rate": hit_rate,
    }

def _get_streaking_players(
    stat_type_raw: str, games_back: int, min_hit_rate_percentage: float, limit: int = 20, threshold: float = 0
) -> List[StreakingPlayerDisplay]:
    
    players_collection = db["players"]
    
    # Parse combined stat types
    stat_types = [s_type.strip().lower() for s_type in stat_type_raw.split('+')]
    # Map to DB fields (pts, reb, ast)
    db_stat_types = []
    stat_mapping = {"points": "pts", "rebounds": "reb", "assists": "ast", "pts": "pts", "reb": "reb", "ast": "ast"}
    for s_type in stat_types:
        mapped = stat_mapping.get(s_type)
        if mapped:
            db_stat_types.append(mapped)
        else: # If an unrecognized stat, skip
            return [] # Or handle error
            
    if not db_stat_types:
        return []

    streaking_players = []
    
    # Iterate through all players to find their best qualifying threshold
    all_players_cursor = players_collection.find({}, {"id": 1, "first_name": 1, "last_name": 1, "team.abbreviation": 1, "_id": 0})
    
    for player_info in all_players_cursor:
        player_id = player_info.get("id")
        first_name = player_info.get("first_name")
        last_name = player_info.get("last_name")
        
        if not player_id or not first_name or not last_name:
            continue

        player_name = f"{first_name} {last_name}"
        team_abbreviation = player_info.get("team", {}).get("abbreviation")
        
        best_threshold = None
        best_hit_rate_data = None
        
        # Iterate downwards through a range of thresholds to find the highest qualifying one
        # This range can be adjusted based on typical prop lines for combined stats
        
        hit_rate_data = _calculate_hit_rate_for_streak(player_id, db_stat_types, float(threshold), games_back)
        
        if hit_rate_data and hit_rate_data["hit_rate"] >= min_hit_rate_percentage:
            best_threshold = float(threshold)
            best_hit_rate_data = hit_rate_data
        
        if best_threshold is not None and best_hit_rate_data is not None:
            prop_string = f"{best_threshold}+ {stat_type_raw.upper()}"
            hit_rate_string = f"{best_hit_rate_data['games_exceeded']}/L{best_hit_rate_data['games_played']} GAMES"
            
            streaking_players.append(
                StreakingPlayerDisplay(
                    player_name=player_name,
                    prop_string=prop_string,
                    hit_rate_string=hit_rate_string,
                    player_id=player_id,
                    team_abbreviation=team_abbreviation
                )
            )
    
    # Sort by hit_rate (descending) and then player_name (ascending)
    def sort_key(player: StreakingPlayerDisplay):
        parts = player.hit_rate_string.split('/L')
        if len(parts) == 2:
            try:
                hits = int(parts[0])
                games_played_str = parts[1].split(' ')[0]
                games_played = int(games_played_str)
                if games_played > 0:
                    return (-(hits / games_played), player.player_name)
            except ValueError:
                pass
        return (0, player.player_name)
        
    streaking_players.sort(key=sort_key, reverse=False)
    
    return streaking_players[:limit]

# --- API Endpoints ---
@app.post("/hit-rate", response_model=PlayerHitRate)
async def get_player_hit_rate(request: HitRateRequest):
    players_collection = db["players"]
    
    # Try searching by first and last name
    name_parts = request.player_name.strip().split()
    player_doc = None
    if len(name_parts) >= 2:
        first_name_regex = f"^{name_parts[0]}$"
        last_name_regex = f"^{name_parts[-1]}$"
        player_doc = players_collection.find_one({
            "first_name": {"$regex": first_name_regex, "$options": "i"},
            "last_name": {"$regex": last_name_regex, "$options": "i"}
        })

    # If not found, fall back to searching the full name field
    if not player_doc:
        player_doc = players_collection.find_one({"full_name": {"$regex": request.player_name, "$options": "i"}})

    if not player_doc:
        raise HTTPException(status_code=404, detail=f"Player '{request.player_name}' not found.")

    player_id = player_doc["id"]
    hit_rate_data = _calculate_hit_rate(player_id, request.stat_type, request.threshold, request.games_back)
    return hit_rate_data

@app.get("/streaking-players", response_model=List[StreakingPlayerDisplay])
async def get_streaking_players_endpoint(
    stat_type: str, threshold: float, games_back: int, min_hit_rate: float = 0.6, limit: int = 20
):
    """
    Retrieves a list of players currently on a 'hit streak' for a given stat and threshold.
    """
    players = _get_streaking_players(stat_type, games_back, min_hit_rate, limit, threshold)
    return players

@app.get("/")
async def root():
    return {"status": "ok", "message": "Welcome to the NBA Player Analytics API"}