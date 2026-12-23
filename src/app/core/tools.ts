import { httpResource } from '@angular/common/http';

export interface Tool {
  name: string;
  /** Position on the pond map, in percent. */
  x: number;
  y: number;
  replaces: string;
  status: string;
  body: string;
  /** One line for the dashboard cards. */
  short: string;
  meaning: string;
}

export const TOOLS: Tool[] = [
  { name: 'Cache', short: 'Planner, tasks and notes in one dashboard.', x: 50, y: 13, replaces: 'nothing, it is new', status: 'Building first', body: 'Planner, tasks and notes in one dashboard. It gives each commitment its share of your week and warns you before you say yes to too much.', meaning: 'Beavers store a winter food cache beside the lodge.' },
  { name: 'Kit', short: 'A Git-compatible core, then pull requests and issues from the terminal.', x: 80, y: 25, replaces: 'Git and gh', status: 'Next', body: 'A Git-compatible core: same objects, same smart HTTP protocol. Then pull requests, issues and repos from the terminal.', meaning: 'A baby beaver: small, and where everything starts.' },
  { name: 'Pond', short: 'A SQL database that speaks the Postgres wire protocol.', x: 87, y: 60, replaces: 'PostgreSQL', status: 'Planned', body: 'SQL, indexes and the Postgres wire protocol first. Then JSON and vectors as extensions.', meaning: 'The pond holds everything the colony needs.' },
  { name: 'Colony', short: 'Install, update and remove every tool with one command.', x: 30, y: 85, replaces: 'Homebrew and rustup', status: 'Planned', body: 'colony install, update and remove, pulling the right build for your OS. Plus this site.', meaning: 'A group of beavers: the whole family.' },
  { name: 'Lodge', short: 'Deploy your apps and read their logs.', x: 70, y: 85, replaces: 'Vercel and Render', status: 'Planned', body: 'lodge deploy and lodge logs, with BeaverBuild building each app before it moves in.', meaning: 'The home a beaver builds. Apps live there.' },
  { name: 'Canal', short: 'A reverse proxy with routing, health checks and TLS.', x: 13, y: 60, replaces: 'Nginx and Traefik', status: 'Later', body: 'A reverse proxy with routing, rate limits, health checks and TLS.', meaning: 'Beavers dig canals to move things between lodges.' },
  { name: 'Chisel', short: 'A coding agent that works until the task is done.', x: 20, y: 25, replaces: 'Claude Code', status: 'Later', body: 'A coding agent that reads files, edits them and runs commands until the task is done.', meaning: 'A beaver’s teeth shape wood like the agent shapes code.' },
];

/** A tool in the backend catalogue (`GET /api/tools`). */
export interface CatalogueTool { id: string; name: string; description: string; url: string; status: 'available' | 'coming_soon'; }

/** A tool this account has signed in to (`GET /api/account/tools`). */
export interface SignedInTool { id: string; name: string; url: string; firstSignedInAt: string; lastSignedInAt: string; }

/** Call from a field initializer: both need an injection context. */
export const catalogue = () => httpResource<CatalogueTool[]>(() => '/api/tools', { defaultValue: [] });
export const signedInTools = () => httpResource<SignedInTool[]>(() => '/api/account/tools', { defaultValue: [] });
