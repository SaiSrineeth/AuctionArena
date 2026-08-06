export const PLAYERS_DATA = [
  // 1. BATSMEN
  {
    id: 101,
    name: "Virat Kohli",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.8,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 8004, Avg: 38.6, SR: 131.9, 100s: 8"
  },
  {
    id: 102,
    name: "Rohit Sharma",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.5,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 6628, Titles: 5, SR: 131.1, 50s: 43"
  },
  {
    id: 103,
    name: "Suryakumar Yadav",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.6,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 3594, SR: 145.3, 360 Degree Hitter"
  },
  {
    id: 104,
    name: "Shubman Gill",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.1,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 3216, Orange Cap 2023, SR: 135.7"
  },
  {
    id: 105,
    name: "Travis Head",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 9.3,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 1100, Powerplay SR: 191.5, High Score: 102*"
  },
  {
    id: 106,
    name: "Shreyas Iyer",
    role: "Batsman",
    category: "Batsmen",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 8.8,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 3127, League Championship Winning Captain 2024"
  },

  // 2. BOWLERS
  {
    id: 201,
    name: "Jasprit Bumrah",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.9,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 165, Econ: 7.30, Yorker Specialist"
  },
  {
    id: 202,
    name: "Mitchell Starc",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 9.2,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 51, Left-arm Pace, Final MOM 2024"
  },
  {
    id: 203,
    name: "Rashid Khan",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 9.7,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 149, Econ: 6.82, Mystery Leg-spinner"
  },
  {
    id: 204,
    name: "Mohammed Shami",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.0,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 127, Purple Cap 2023, Seam Master"
  },
  {
    id: 205,
    name: "Trent Boult",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 8.9,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 121, 1st Over Wicket King"
  },
  {
    id: 206,
    name: "Yuzvendra Chahal",
    role: "Bowler",
    category: "Bowlers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.1,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 205, Highest Wicket Taker in League History"
  },

  // 3. WICKETKEEPERS
  {
    id: 301,
    name: "Rishabh Pant",
    role: "Wicketkeeper",
    category: "Wicketkeepers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.4,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 3284, SR: 148.9, Dismissals: 90+"
  },
  {
    id: 302,
    name: "MS Dhoni",
    role: "Wicketkeeper",
    category: "Wicketkeepers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.7,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 5243, Titles: 5, Stumps: 42, Finisher Legend"
  },
  {
    id: 303,
    name: "Heinrich Klaasen",
    role: "Wicketkeeper",
    category: "Wicketkeepers",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 9.5,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 993, Spin Destroyer, SR: 168.3"
  },
  {
    id: 304,
    name: "KL Rahul",
    role: "Wicketkeeper",
    category: "Wicketkeepers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.0,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 4683, Avg: 45.4, 100s: 4"
  },
  {
    id: 305,
    name: "Sanju Samson",
    role: "Wicketkeeper",
    category: "Wicketkeepers",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.1,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 4419, SR: 138.9, 100s: 3"
  },

  // 4. ALL-ROUNDERS
  {
    id: 401,
    name: "Hardik Pandya",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.4,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 2525, Wickets: 64, Title Captain"
  },
  {
    id: 402,
    name: "Ravindra Jadeja",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: false,
    rating: 9.3,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 2959, Wickets: 160, Gun Fielder"
  },
  {
    id: 403,
    name: "Sunil Narine",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 9.6,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "MVP 2024, Runs: 1534, Wickets: 180, SR: 165+"
  },
  {
    id: 404,
    name: "Glenn Maxwell",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 8.8,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Big Show, SR: 156.7, Off-spin Wickets: 37"
  },
  {
    id: 405,
    name: "Marcus Stoinis",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 8.7,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 1626, High Score 124*, Wickets: 40"
  },
  {
    id: 406,
    name: "Sam Curran",
    role: "All-rounder",
    category: "All-rounders",
    base_price: 20000000, // 2 Cr
    is_overseas: true,
    rating: 8.6,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 58, Death Overs Specialist, Left-hand Bat"
  },

  // 5. UNCAPPED PLAYERS
  {
    id: 501,
    name: "Rinku Singh",
    role: "Batsman",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 9.0,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Clutch Finisher, 5 Sixes in an Over, Avg: 36.4"
  },
  {
    id: 502,
    name: "Abhishek Sharma",
    role: "All-rounder",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 8.9,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Runs: 1376, Powerplay SR: 200+, Slow Left-arm"
  },
  {
    id: 503,
    name: "Harshit Rana",
    role: "Bowler",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 8.5,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Wickets: 25, Fast Bouncer & Slower Ball"
  },
  {
    id: 504,
    name: "Ayush Badoni",
    role: "Batsman",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 8.2,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Middle-order Stabilizer, 360 Degree Sweeps"
  },
  {
    id: 505,
    name: "Mayank Yadav",
    role: "Bowler",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 8.8,
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80",
    stats: "Speedster 156.7 km/h, MOM on Debut"
  },
  {
    id: 506,
    name: "Jitesh Sharma",
    role: "Wicketkeeper",
    category: "Uncapped",
    base_price: 3000000, // 30 Lakhs
    is_overseas: false,
    rating: 8.3,
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=400&q=80",
    stats: "Aggressive Keeper-Batsman, High SR in Death"
  }
];
