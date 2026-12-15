import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

const overseasNames = new Set([
  'David Miller', 'Dewald Brevis', 'Finn Allen', 'Pathum Nissanka', 'Rovman Powell', 
  'Ryan Rickelton', 'Sherfane Rutherford', 'Shimron Hetmyer', 'Tim David', 'Travis Head', 'Tristan Stubbs',
  'Adam Milne', 'Akeal Hosein', 'Allah Ghafanzar', 'Anrich Nortje', 'Ben Dwarshuis', 
  'Dushmantha Chameera', 'Jofra Archer', 'Josh Hazlewood', 'Kagiso Rabada', 'Kyle Jamieson', 
  'Lungi Ngidi', 'Luke Wood', 'Matheesha Pathirana', 'Matt Henry', 'Mitchell Starc', 
  'Mustafizur Rahman', 'Nandre Burger', 'Noor Ahmad', 'Pat Cummins', 'Rashid Khan', 
  'Spencer Johnson', 'Trent Boult', 'Ben Duckett', 'Heinrich Klaasen', 'Jordan Cox', 
  'Jos Buttler', 'Josh Inglis', 'Nicholas Pooran', 'Phil Salt', 'Quinton de Kock', 'Tim Seifert',
  'Aiden Markram', 'Cameron Green', 'Cooper Connolly', 'Glenn Phillips', 'Jack Edwards', 
  'Jamie Overton', 'Liam Livingstone', 'Matthew Short', 'Mitchell Santner', 'Rachin Ravindra', 
  'Romario Shepherd', 'Sunil Narine', 'Wanindu Hasaranga', 'Will Jacks', 'Zak Foulkes'
]);

const roleOrder = { 'batsman': 1, 'wk': 2, 'bowler': 3, 'allrounder': 4 };
const roleNameMap = {
  'batsman': 'Batsman',
  'wk': 'Wicketkeeper',
  'bowler': 'Bowler',
  'allrounder': 'All-rounder'
};
const categoryNameMap = {
  'batsman': 'Batsmen',
  'wk': 'Wicketkeepers',
  'bowler': 'Bowlers',
  'allrounder': 'All-rounders'
};

async function main() {
  const sb = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await sb.from('players').select('*');
  if (error) {
    console.error('Supabase fetch error:', error);
    process.exit(1);
  }

  console.log(`Fetched ${data.length} players from Supabase`);

  const processed = data.map((p, idx) => {
    const roleKey = p.role?.toLowerCase() || 'batsman';
    const role = roleNameMap[roleKey] || 'Batsman';
    const category = categoryNameMap[roleKey] || 'Batsmen';
    const isOverseas = overseasNames.has(p.name);
    const isUncapped = p.category === 'uncapped';

    // Calculate rating for AI analysis
    let rating = p.rating;
    if (!rating || rating === 5) {
      if (['Virat Kohli', 'Jasprit Bumrah', 'Rohit Sharma', 'Heinrich Klaasen', 'Rashid Khan', 'MS Dhoni'].includes(p.name)) rating = 9.8;
      else if (['Travis Head', 'Mitchell Starc', 'Pat Cummins', 'Suryakumar Yadav', 'Sunil Narine', 'Nicholas Pooran', 'Rishabh Pant'].includes(p.name)) rating = 9.5;
      else if (isUncapped) rating = 8.2 + (idx % 10) * 0.1;
      else rating = 8.7 + (idx % 10) * 0.1;
      rating = +rating.toFixed(1);
    }

    return {
      id: p.id,
      name: p.name,
      role: role,
      category: category,
      base_price: p.base_price || 20000000,
      is_overseas: isOverseas,
      is_uncapped: isUncapped,
      rating: rating,
      image: `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=0F172A&color=38BDF8&size=200&bold=true&font-size=0.4`,
      stats: isUncapped ? `Emerging Talent • ${role}` : `League Pro • ${role}`,
      sort_order: roleOrder[roleKey] || 5
    };
  });

  // Sort by strictly: Batsmen (1) -> Wicketkeepers (2) -> Bowlers (3) -> All-rounders (4)
  processed.sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    if (a.is_uncapped !== b.is_uncapped) return a.is_uncapped ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  const fileContent = `/**
 * Complete AuctionArena Players Dataset (166 Players)
 * Ordered strictly: Batsmen -> Wicketkeepers -> Bowlers -> All-rounders
 */
export const PLAYERS_DATA = ${JSON.stringify(processed, null, 2)};

export function sortPlayersByRoleOrder(players) {
  const roleOrder = { 'Batsman': 1, 'Wicketkeeper': 2, 'Bowler': 3, 'All-rounder': 4 };
  return [...players].sort((a, b) => {
    const orderA = roleOrder[a.role] || 5;
    const orderB = roleOrder[b.role] || 5;
    if (orderA !== orderB) return orderA - orderB;
    if (a.is_uncapped !== b.is_uncapped) return a.is_uncapped ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}
`;

  fs.writeFileSync(path.join(__dirname, 'playersData.js'), fileContent, 'utf-8');
  console.log('Successfully written 166 players to playersData.js');
}

main().catch(console.error);
