import { players, getAllRosterPlayers } from './roster.js';
import { savePersistentData } from './firebase.js';
import {
    CURRENT_TEAM_ID,
    getActiveTeamConfig,
    getTeamStorageKey,
    getTeamStorageItem,
    setTeamStorageItem
} from './tenant.js';

// Default Albion 14 CMSA Boys U13 Tier 2 Standings Seed (only seeded when CURRENT_TEAM_ID === 'albion14')
const ALBION14_STANDINGS_SEED = [
    { id: 1, rank: 1, name: "Blizzard Alliance 14 Boys", team: "Blizzard Alliance 14 Boys", gp: 2, w: 2, t: 0, l: 0, pts: 6, gf: 11, ga: 4, gd: 7, isUs: false },
    { id: 2, rank: 2, name: "Foothills 2014 Prospects", team: "Foothills 2014 Prospects", gp: 2, w: 2, t: 0, l: 0, pts: 6, gf: 9, ga: 4, gd: 5, isUs: false },
    { id: 3, rank: 3, name: "Villains Cyclones 14", team: "Villains Cyclones 14", gp: 2, w: 2, t: 0, l: 0, pts: 6, gf: 9, ga: 5, gd: 4, isUs: false },
    { id: 4, rank: 4, name: "EMFC Juventus 14", team: "EMFC Juventus 14", gp: 2, w: 2, t: 0, l: 0, pts: 6, gf: 11, ga: 8, gd: 3, isUs: false },
    { id: 5, rank: 5, name: "CalGlen Royals 14", team: "CalGlen Royals 14", gp: 2, w: 2, t: 0, l: 0, pts: 6, gf: 9, ga: 7, gd: 2, isUs: false },
    { id: 6, rank: 6, name: "SWU Barca 14B", team: "SWU Barca 14B", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 9, ga: 5, gd: 4, isUs: false },
    { id: 7, rank: 7, name: "SWU Atletico 14B", team: "SWU Atletico 14B", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 9, ga: 7, gd: 2, isUs: false },
    { id: 8, rank: 8, name: "Blizzard United 14 Boys", team: "Blizzard United 14 Boys", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 6, ga: 5, gd: 1, isUs: false },
    { id: 9, rank: 9, name: "Rockies Albion 14", team: "Rockies Albion 14", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 7, ga: 6, gd: 1, isUs: true },
    { id: 10, rank: 10, name: "WHU West Hills Gunners 14", team: "WHU West Hills Gunners 14", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 9, ga: 9, gd: 0, isUs: false },
    { id: 11, rank: 11, name: "Airdrie F.C. Dynamo 14", team: "Airdrie F.C. Dynamo 14", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 9, ga: 9, gd: 0, isUs: false },
    { id: 12, rank: 12, name: "MUSC Storm 14", team: "MUSC Storm 14", gp: 2, w: 1, t: 0, l: 1, pts: 3, gf: 5, ga: 6, gd: -1, isUs: false },
    { id: 13, rank: 13, name: "Chinooks FC Premiers 2014", team: "Chinooks FC Premiers 2014", gp: 2, w: 0, t: 1, l: 1, pts: 1, gf: 3, ga: 5, gd: -2, isUs: false },
    { id: 14, rank: 14, name: "New Frontier SC 2014 Boys (Keith)", team: "New Frontier SC 2014 Boys (Keith)", gp: 2, w: 0, t: 1, l: 1, pts: 1, gf: 5, ga: 7, gd: -2, isUs: false },
    { id: 15, rank: 15, name: "RANGERS ATHLETICS 14", team: "RANGERS ATHLETICS 14", gp: 2, w: 0, t: 0, l: 2, pts: 0, gf: 5, ga: 8, gd: -3, isUs: false },
    { id: 16, rank: 16, name: "Spartans Admirals", team: "Spartans Admirals", gp: 2, w: 0, t: 0, l: 2, pts: 0, gf: 7, ga: 12, gd: -5, isUs: false },
    { id: 17, rank: 17, name: "CCFC Calgary City FC Whitecaps 2014", team: "CCFC Calgary City FC Whitecaps 2014", gp: 2, w: 0, t: 0, l: 2, pts: 0, gf: 5, ga: 11, gd: -6, isUs: false },
    { id: 18, rank: 18, name: "CWFC B2014 Green", team: "CWFC B2014 Green", gp: 2, w: 0, t: 0, l: 2, pts: 0, gf: 2, ga: 12, gd: -10, isUs: false }
];

export const initialLeagueStandings = CURRENT_TEAM_ID === 'albion14' ? ALBION14_STANDINGS_SEED : [];

/**
 * Dynamically checks whether a standings row belongs to the active team
 * using config.teamName / config.name, config.shortName, and config.standingsMatchKeywords.
 */
export function isOurTeamInStandings(teamName, explicitFlag = false) {
    if (explicitFlag) return true;
    if (!teamName || typeof teamName !== 'string') return false;

    const lower = teamName.toLowerCase().trim();
    const config = getActiveTeamConfig();
    const matchTokens = [
        config.teamName,
        config.name,
        config.fullName,
        config.shortName,
        ...(Array.isArray(config.standingsMatchKeywords) ? config.standingsMatchKeywords : [])
    ]
        .filter(token => typeof token === 'string' && token.trim().length >= 3)
        .map(token => token.toLowerCase().trim());

    return matchTokens.some(token => lower.includes(token) || token.includes(lower));
}

function escapeStandingsHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function compareByRank(a, b) {
    const rankA = Number.isFinite(Number(a.rank)) && Number(a.rank) > 0 ? Number(a.rank) : Number.MAX_SAFE_INTEGER;
    const rankB = Number.isFinite(Number(b.rank)) && Number(b.rank) > 0 ? Number(b.rank) : Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) return rankA - rankB;
    return (a._origIdx ?? 0) - (b._origIdx ?? 0);
}

export function normalizeStandingItem(team, idx = 0) {
    if (!team || typeof team !== 'object') {
        return {
            id: idx + 1,
            rank: idx + 1,
            name: `Team ${idx + 1}`,
            team: `Team ${idx + 1}`,
            gp: 0, w: 0, l: 0, t: 0, gf: 0, ga: 0, gd: 0, pts: 0, isUs: false
        };
    }
    const teamName = String(team.name || team.team || team.teamName || team.club || `Team ${idx + 1}`).trim();
    const gp = Number(team.gp ?? team.played ?? 0) || 0;
    const w = Number(team.w ?? team.wins ?? 0) || 0;
    const l = Number(team.l ?? team.losses ?? 0) || 0;
    const t = Number(team.t ?? team.ties ?? team.d ?? team.draws ?? 0) || 0;
    const gf = Number(team.gf ?? team.goalsFor ?? 0) || 0;
    const ga = Number(team.ga ?? team.goalsAgainst ?? 0) || 0;
    const rawGd = (team.gd !== undefined && team.gd !== null && team.gd !== '') ? Number(team.gd) : NaN;
    const gd = Number.isFinite(rawGd) ? rawGd : (gf - ga);
    const rawPts = (team.pts !== undefined && team.pts !== null && team.pts !== '') ? Number(team.pts) : NaN;
    const pts = Number.isFinite(rawPts) ? rawPts : ((w * 3) + (t * 1));
    const rawRank = (team.rank !== undefined && team.rank !== null && team.rank !== '') ? Number(team.rank) : NaN;
    const rank = Number.isFinite(rawRank) && rawRank > 0 ? rawRank : (idx + 1);
    const isUs = isOurTeamInStandings(teamName, Boolean(team.isUs));

    return {
        id: team.id || idx + 1,
        rank,
        name: teamName,
        team: teamName,
        gp, w, l, t, gf, ga, gd, pts, isUs
    };
}

export let leagueStandings = (() => {
    try {
        const saved =
            getTeamStorageItem('standings_v4', 'rfc14_standings_v4') ||
            getTeamStorageItem('standings', 'rfc14_standings');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                if (parsed.length === 0 && CURRENT_TEAM_ID !== 'albion14') {
                    return [];
                }
                if (parsed.length > 0 && (parsed[0].name || parsed[0].team)) {
                    return parsed.map((item, idx) => normalizeStandingItem(item, idx));
                }
            }
        }
    } catch {}

    if (CURRENT_TEAM_ID === 'albion14') {
        return ALBION14_STANDINGS_SEED.map((item, idx) => normalizeStandingItem(item, idx));
    }

    return [];
})();

export function updateLeagueStandings(newStandings) {
    if (Array.isArray(newStandings)) {
        leagueStandings = newStandings
            .map((item, idx) => ({ ...normalizeStandingItem(item, idx), _origIdx: idx }))
            .sort(compareByRank)
            .map(({ _origIdx, ...item }) => item);
        try {
            setTeamStorageItem('standings_v4', leagueStandings);
            setTeamStorageItem('standings', leagueStandings);
        } catch {}
    }
}

export function saveLeagueStandings(matchState, scheduleEvents) {
    leagueStandings = leagueStandings
        .map((item, idx) => ({ ...normalizeStandingItem(item, idx), _origIdx: idx }))
        .sort(compareByRank)
        .map(({ _origIdx, ...item }) => item);

    try {
        localStorage.setItem(getTeamStorageKey('standings_v4'), JSON.stringify(leagueStandings));
        setTeamStorageItem('standings_v4', leagueStandings);
        setTeamStorageItem('standings', leagueStandings);
    } catch {}
    savePersistentData(matchState || null, leagueStandings, scheduleEvents || null);
}

export function getSortedStandings() {
    return [...leagueStandings]
        .map((t, idx) => ({ ...normalizeStandingItem(t, idx), _origIdx: idx }))
        .sort(compareByRank)
        .map(({ _origIdx, ...team }) => {
            const gd = Number.isFinite(Number(team.gd)) ? Number(team.gd) : (team.gf - team.ga);
            return {
                ...team,
                gd,
                gdDisplay: gd > 0 ? `+${gd}` : `${gd}`
            };
        });
}

export function getOpponentStanding(opponentName) {
    if (!opponentName || typeof opponentName !== 'string') return null;
    const sorted = getSortedStandings();
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const target = norm(opponentName);
    if (!target) return null;

    let idx = sorted.findIndex(t => norm(t.name) === target || norm(t.team) === target);
    if (idx === -1) {
        idx = sorted.findIndex(t => {
            const tNorm = norm(t.name || t.team);
            return tNorm && (tNorm.includes(target) || target.includes(tNorm));
        });
    }
    // Specific match-up heuristics for CMSA abbreviations
    if (idx === -1) {
        if (target.includes('atletico')) idx = sorted.findIndex(t => norm(t.name).includes('atletico'));
        else if (target.includes('cwfc')) idx = sorted.findIndex(t => norm(t.name).includes('cwfc'));
        else if (target.includes('whitecaps') || target.includes('ccfc')) idx = sorted.findIndex(t => norm(t.name).includes('whitecaps'));
        else if (target.includes('calglen')) idx = sorted.findIndex(t => norm(t.name).includes('calglen'));
        else if (target.includes('musc') || target.includes('storm')) idx = sorted.findIndex(t => norm(t.name).includes('storm'));
        else if (target.includes('airdrie')) idx = sorted.findIndex(t => norm(t.name).includes('airdrie'));
        else if (target.includes('blizzard')) idx = sorted.findIndex(t => norm(t.name).includes('blizzard') && norm(t.name).includes('alliance'));
        else if (target.includes('villains')) idx = sorted.findIndex(t => norm(t.name).includes('villains'));
        else if (target.includes('rangers')) idx = sorted.findIndex(t => norm(t.name).includes('rangers'));
        else if (target.includes('frontier')) idx = sorted.findIndex(t => norm(t.name).includes('frontier'));
        else if (target.includes('emfc') || target.includes('juventus')) idx = sorted.findIndex(t => norm(t.name).includes('juventus'));
        else if (target.includes('chinooks')) idx = sorted.findIndex(t => norm(t.name).includes('chinooks'));
    }

    if (idx === -1) return null;
    const team = sorted[idx];
    const gp = team.gp !== undefined ? team.gp : (team.w + team.l + team.t);
    const gd = Number.isFinite(Number(team.gd)) ? Number(team.gd) : (team.gf - team.ga);
    const gdDisplay = gd > 0 ? `+${gd}` : `${gd}`;

    return {
        ...team,
        rank: team.rank,
        gp,
        pts: team.pts,
        gd,
        gdDisplay,
        name: team.name || team.team
    };
}

export function renderStandings(isCoachMode) {
    const tbody = document.getElementById('standings-table-body');
    const coachBtn = document.getElementById('btn-open-edit-standings');
    if (coachBtn) {
        coachBtn.style.display = isCoachMode ? 'inline-flex' : 'none';
    }

    if (!tbody) return;

    const sorted = getSortedStandings();
    const activeConfig = getActiveTeamConfig();

    if (sorted.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="py-8 px-4 text-center text-xs text-zinc-400">
                    No league standings recorded yet for <strong class="text-white">${escapeStandingsHtml(activeConfig.name)}</strong> (${escapeStandingsHtml(activeConfig.division)}).
                    ${isCoachMode ? ' Click <strong>Edit Standings</strong> to paste or enter your division table.' : ''}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = sorted.map(team => {
        const teamName = team.team || 'Unknown Team';
        const isOurTeam = isOurTeamInStandings(teamName, Boolean(team.isUs));
        const rowClass = isOurTeam 
            ? 'brand-standings-row font-bold text-white' 
            : 'border-b border-zinc-800/60 hover:bg-zinc-800/30 text-zinc-300';
        
        return `
            <tr class="${rowClass} transition text-xs">
                <td class="py-2.5 px-3 text-center font-extrabold ${team.rank <= 3 ? 'text-amber-400' : 'text-zinc-500'}">
                    ${team.rank}
                </td>
                <td class="py-2.5 px-3">
                    <div class="flex items-center space-x-2">
                        ${isOurTeam 
                            ? `<span class="w-2 h-2 rounded-full bg-blue-400 ring-4 ring-blue-500/20"></span>` 
                            : `<span class="w-1.5 h-1.5 rounded-full bg-zinc-600"></span>`}
                        <span class="${isOurTeam ? 'text-white font-black' : 'text-zinc-200 font-semibold'}">${escapeStandingsHtml(teamName)}</span>
                        ${isOurTeam ? `<span class="text-[9px] uppercase px-1.5 py-0.5 rounded bg-blue-900 border border-blue-500/40 text-blue-200 font-bold">Our Team</span>` : ''}
                    </div>
                </td>
                <td class="py-2.5 px-2 text-center text-zinc-400 font-mono">${team.gp}</td>
                <td class="py-2.5 px-2 text-center text-emerald-400 font-bold font-mono">${team.w}</td>
                <td class="py-2.5 px-2 text-center text-amber-400 font-mono">${team.t}</td>
                <td class="py-2.5 px-2 text-center text-rose-400 font-mono">${team.l}</td>
                <td class="py-2.5 px-2 text-center text-zinc-400 hidden sm:table-cell font-mono">${team.gf}</td>
                <td class="py-2.5 px-2 text-center text-zinc-400 hidden sm:table-cell font-mono">${team.ga}</td>
                <td class="py-2.5 px-2 text-center font-mono ${team.gd > 0 ? 'text-emerald-400' : (team.gd < 0 ? 'text-rose-400' : 'text-zinc-400')}">
                    ${team.gd > 0 ? '+' + team.gd : team.gd}
                </td>
                <td class="py-2.5 px-3 text-center font-black text-amber-400 text-sm font-mono">${team.pts}</td>
            </tr>
        `;
    }).join('');
}

// Edit Standings Modal Logic
export function openEditStandingsModal() {
    const modal = document.getElementById('edit-standings-modal');
    const container = document.getElementById('edit-standings-list');
    if (!modal || !container) return;

    leagueStandings = leagueStandings
        .map((item, idx) => ({ ...normalizeStandingItem(item, idx), _origIdx: idx }))
        .sort(compareByRank)
        .map(({ _origIdx, ...item }) => item);

    container.innerHTML = leagueStandings.map((team, idx) => `
        <div class="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-2">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-1 min-w-0">
                    <div class="w-14 flex-shrink-0">
                        <input type="number" min="1" value="${team.rank}" data-idx="${idx}" data-field="rank" title="Rank" aria-label="Rank" class="w-full bg-zinc-900 text-amber-400 font-black font-mono text-xs px-2 py-1.5 rounded-lg border border-zinc-700 text-center focus:outline-none focus:border-amber-500">
                    </div>
                    <input type="text" value="${escapeStandingsHtml(team.team)}" data-idx="${idx}" data-field="team" class="bg-zinc-900 text-white font-bold text-xs px-2.5 py-1.5 rounded-lg border border-zinc-700 flex-1 min-w-0 focus:outline-none focus:border-blue-500">
                </div>
                <button type="button" onclick="window.deleteStandingsTeam(${idx})" class="text-rose-400 hover:text-rose-300 text-xs font-semibold px-2 py-1 flex-shrink-0">Delete</button>
            </div>
            <div class="grid grid-cols-8 gap-1 text-center text-[10px]">
                <div>
                    <label class="block text-zinc-500 font-bold">GP</label>
                    <input type="number" value="${team.gp}" data-idx="${idx}" data-field="gp" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-emerald-500 font-bold">W</label>
                    <input type="number" value="${team.w}" data-idx="${idx}" data-field="w" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-amber-500 font-bold">T</label>
                    <input type="number" value="${team.t}" data-idx="${idx}" data-field="t" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-rose-500 font-bold">L</label>
                    <input type="number" value="${team.l}" data-idx="${idx}" data-field="l" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-zinc-500 font-bold">GF</label>
                    <input type="number" value="${team.gf}" data-idx="${idx}" data-field="gf" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-zinc-500 font-bold">GA</label>
                    <input type="number" value="${team.ga}" data-idx="${idx}" data-field="ga" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-zinc-400 font-bold">GD</label>
                    <input type="number" value="${team.gd}" data-idx="${idx}" data-field="gd" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs">
                </div>
                <div>
                    <label class="block text-amber-400 font-bold">PTS</label>
                    <input type="number" value="${team.pts}" data-idx="${idx}" data-field="pts" class="w-full bg-zinc-900 border border-zinc-700 rounded px-1 py-1 text-center text-white text-xs font-bold">
                </div>
            </div>
        </div>
    `).join('');

    modal.classList.remove('hidden');
}

export function closeEditStandingsModal() {
    const modal = document.getElementById('edit-standings-modal');
    if (modal) modal.classList.add('hidden');
}

export function addStandingsTeam() {
    const nextRank = leagueStandings.reduce((max, t) => Math.max(max, Number(t.rank) || 0), 0) + 1;
    leagueStandings.push({
        rank: nextRank,
        name: "New CMSA Team",
        team: "New CMSA Team",
        gp: 0, w: 0, l: 0, t: 0, gf: 0, ga: 0, gd: 0, pts: 0
    });
    openEditStandingsModal();
}

export function deleteStandingsTeam(index) {
    leagueStandings.splice(index, 1);
    openEditStandingsModal();
}

export function saveEditedStandings(matchState, scheduleEvents, onUpdate) {
    const container = document.getElementById('edit-standings-list');
    if (!container) return;

    const inputs = container.querySelectorAll('input[data-idx]');
    inputs.forEach(inp => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        const field = inp.getAttribute('data-field');
        if (leagueStandings[idx]) {
            if (field === 'team') {
                const updatedName = inp.value.trim() || leagueStandings[idx].team;
                leagueStandings[idx].team = updatedName;
                leagueStandings[idx].name = updatedName;
                leagueStandings[idx].isUs = isOurTeamInStandings(updatedName, false);
            } else if (field === 'rank') {
                const parsedRank = parseInt(inp.value, 10);
                leagueStandings[idx].rank = Number.isFinite(parsedRank) && parsedRank > 0 ? parsedRank : (idx + 1);
            } else {
                const parsedNum = parseInt(inp.value, 10);
                leagueStandings[idx][field] = Number.isFinite(parsedNum) ? parsedNum : 0;
            }
        }
    });

    closeEditStandingsModal();
    saveLeagueStandings(matchState, scheduleEvents);
    if (typeof onUpdate === 'function') onUpdate();
}

// Standings Scanners & Import
let pendingScannedStandings = null;

export function renderPendingStandingsPreview(teams, sourceLabel = 'Extracted Table') {
    const previewContainer = document.getElementById('ai-scanned-preview');
    const applyBtn = document.getElementById('btn-apply-ai-standings');
    const statusEl = document.getElementById('ai-scanner-status');

    const sortedTeams = [...teams]
        .map((t, idx) => ({ ...normalizeStandingItem(t, idx), _origIdx: idx }))
        .sort(compareByRank)
        .map(({ _origIdx, ...t }) => t);

    if (statusEl) {
        statusEl.innerHTML = `
            <div class="text-xs text-emerald-400 font-bold flex items-center space-x-1.5 py-1">
                <span>✓</span> <span>Successfully loaded ${sortedTeams.length} teams from ${escapeStandingsHtml(sourceLabel)}!</span>
            </div>
        `;
    }

    if (previewContainer) {
        previewContainer.classList.remove('hidden');
        previewContainer.innerHTML = `
            <div class="p-3 bg-zinc-950 border border-emerald-500/40 rounded-xl space-y-2 max-h-60 overflow-y-auto">
                <div class="flex items-center justify-between border-b border-zinc-800 pb-1.5">
                    <span class="text-xs font-bold text-emerald-400">Preview: ${sortedTeams.length} Teams (${escapeStandingsHtml(sourceLabel)})</span>
                    <span class="text-[10px] text-zinc-400">Sorted by Rank column • Click "Apply" below to save</span>
                </div>
                <table class="w-full text-left text-[11px]">
                    <thead>
                        <tr class="text-zinc-500 border-b border-zinc-800 text-[10px]">
                            <th class="py-1 px-1">#</th>
                            <th class="py-1 px-1">Team</th>
                            <th class="py-1 px-1 text-center">GP</th>
                            <th class="py-1 px-1 text-center">W</th>
                            <th class="py-1 px-1 text-center">T</th>
                            <th class="py-1 px-1 text-center">L</th>
                            <th class="py-1 px-1 text-center font-bold text-amber-400">PTS</th>
                            <th class="py-1 px-1 text-center">GF</th>
                            <th class="py-1 px-1 text-center">GA</th>
                            <th class="py-1 px-1 text-center">GD</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-zinc-900">
                        ${sortedTeams.map(t => {
                            const isOurTeam = isOurTeamInStandings(t.team || t.name, Boolean(t.isUs));
                            return `
                            <tr class="${isOurTeam ? 'bg-blue-950/60 font-bold text-blue-200' : 'text-zinc-300'}">
                                <td class="py-1 px-1 text-zinc-500 font-bold">${t.rank}</td>
                                <td class="py-1 px-1 font-semibold truncate max-w-[150px]">${escapeStandingsHtml(t.team)}</td>
                                <td class="py-1 px-1 text-center font-mono text-zinc-300">${t.gp}</td>
                                <td class="py-1 px-1 text-center font-mono text-emerald-400">${t.w}</td>
                                <td class="py-1 px-1 text-center font-mono text-amber-400">${t.t}</td>
                                <td class="py-1 px-1 text-center font-mono text-rose-400">${t.l}</td>
                                <td class="py-1 px-1 text-center font-mono font-black text-amber-300">${t.pts}</td>
                                <td class="py-1 px-1 text-center font-mono text-zinc-400">${t.gf}</td>
                                <td class="py-1 px-1 text-center font-mono text-zinc-400">${t.ga}</td>
                                <td class="py-1 px-1 text-center font-mono ${t.gd > 0 ? 'text-emerald-400' : (t.gd < 0 ? 'text-rose-400' : 'text-zinc-400')}">
                                    ${t.gd > 0 ? `+${t.gd}` : t.gd}
                                </td>
                            </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    if (applyBtn) {
        applyBtn.classList.remove('hidden');
        applyBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function detectHeaderColumnOrder(headerLine) {
    const tokens = headerLine
        .split(/[\t,|]+|\s+/)
        .map(t => t.trim().toLowerCase().replace(/[^a-z0-9#+\-]/g, ''))
        .filter(Boolean);

    const statCols = [];
    for (const tok of tokens) {
        if (tok === 'gp' || tok === 'played' || tok === 'games') statCols.push('gp');
        else if (tok === 'w' || tok === 'win' || tok === 'wins') statCols.push('w');
        else if (tok === 't' || tok === 'tie' || tok === 'ties' || tok === 'd' || tok === 'draw' || tok === 'draws') statCols.push('t');
        else if (tok === 'l' || tok === 'loss' || tok === 'losses') statCols.push('l');
        else if (tok === 'pts' || tok === 'pt' || tok === 'points' || tok === 'point') statCols.push('pts');
        else if (tok === 'gf' || tok === 'goalsfor') statCols.push('gf');
        else if (tok === 'ga' || tok === 'goalsagainst') statCols.push('ga');
        else if (tok === 'gd' || tok === 'diff' || tok === '+-' || tok === 'goaldiff') statCols.push('gd');
    }

    return statCols.length >= 4 ? statCols : null;
}

function mapStandingNumbers(nums, headerOrder = null) {
    if (Array.isArray(headerOrder) && headerOrder.length >= 4 && nums.length >= headerOrder.length) {
        const mapped = { gp: 0, w: 0, t: 0, l: 0, pts: undefined, gf: 0, ga: 0, gd: undefined };
        headerOrder.forEach((col, i) => {
            if (nums[i] !== undefined && Number.isFinite(nums[i])) {
                mapped[col] = nums[i];
            }
        });
        if (mapped.gd === undefined) mapped.gd = mapped.gf - mapped.ga;
        if (mapped.pts === undefined) mapped.pts = (mapped.w * 3) + mapped.t;
        return mapped;
    }

    // Default CMSA column order: GP, W, T, L, PTS, GF, GA, GD
    // Auto-detect alternate order GP, W, T, L, GF, GA, GD, PTS when PTS is clearly the 8th stat
    if (nums.length >= 8) {
        const gp = nums[0] || 0;
        const w = nums[1] || 0;
        const t = nums[2] || 0;
        const l = nums[3] || 0;
        const expectedPts = (w * 3) + t;
        const looksLikePtsLast =
            nums[4] !== expectedPts &&
            nums[7] === expectedPts &&
            (nums[4] - nums[5] === nums[6]);

        if (looksLikePtsLast) {
            return { gp, w, t, l, gf: nums[4] || 0, ga: nums[5] || 0, gd: nums[6] || 0, pts: nums[7] || 0 };
        }
        return { gp, w, t, l, pts: nums[4] || 0, gf: nums[5] || 0, ga: nums[6] || 0, gd: nums[7] || 0 };
    }

    if (nums.length === 7) {
        const gp = nums[0] || 0, w = nums[1] || 0, t = nums[2] || 0, l = nums[3] || 0;
        const pts = nums[4] || 0, gf = nums[5] || 0, ga = nums[6] || 0;
        return { gp, w, t, l, pts, gf, ga, gd: gf - ga };
    }

    if (nums.length === 6) {
        const gp = nums[0] || 0, w = nums[1] || 0, t = nums[2] || 0, l = nums[3] || 0;
        const expectedPts = (w * 3) + t;
        if (nums[4] !== expectedPts && nums[5] === expectedPts) {
            return { gp, w, t, l, gf: 0, ga: 0, gd: nums[4] || 0, pts: nums[5] || 0 };
        }
        return { gp, w, t, l, pts: nums[4] || 0, gf: 0, ga: 0, gd: nums[5] || 0 };
    }

    const gp = nums[0] || 0, w = nums[1] || 0, t = nums[2] || 0, l = nums[3] || 0;
    const pts = nums[4] !== undefined ? nums[4] : ((w * 3) + t);
    return { gp, w, t, l, pts, gf: 0, ga: 0, gd: 0 };
}

export function parseCmsaTextTable(rawText) {
    if (!rawText || !rawText.trim()) return [];
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsedTeams = [];
    let headerOrder = null;

    for (const rawLine of lines) {
        // Detect and capture table header lines (e.g., "Rank  Team  GP  W  T  L  PTS  GF  GA  GD")
        if (/^(#|rank|pos|position|pl|place|standing|team|club|gp|played|pts|points|w|wins|t|ties|l|losses|gf|ga|gd)\b/i.test(rawLine) || /^#[\s\t,]+/i.test(rawLine)) {
            const detected = detectHeaderColumnOrder(rawLine);
            if (detected) headerOrder = detected;
            continue;
        }

        // 1. Try tab-separated (direct HTML/spreadsheet table copy)
        if (rawLine.includes('\t')) {
            const cells = rawLine.split(/\t+/).map(p => p.trim()).filter(Boolean);
            if (cells.length >= 6) {
                let rank = null;
                let startIdx = 0;
                const firstRankMatch = cells[0].match(/^#?(\d+)(?:st|nd|rd|th)?[.)]?$/i);
                if (firstRankMatch) {
                    rank = parseInt(firstRankMatch[1], 10);
                    startIdx = 1;
                }
                const remaining = cells.slice(startIdx);
                if (remaining.length >= 6) {
                    const teamName = remaining[0];
                    const statCells = remaining.slice(1).filter(c => /^[+-]?\d+$/.test(c));
                    if (teamName && statCells.length >= 5) {
                        const nums = statCells.map(n => parseInt(n, 10));
                        const stats = mapStandingNumbers(nums, headerOrder);
                        const isUs = isOurTeamInStandings(teamName, false);
                        parsedTeams.push({
                            ...normalizeStandingItem({
                                rank: rank || (parsedTeams.length + 1),
                                team: teamName,
                                name: teamName,
                                ...stats,
                                isUs
                            }, parsedTeams.length),
                            _origIdx: parsedTeams.length
                        });
                        continue;
                    }
                }
            }
        }

        // 2. Try comma-separated CSV rows
        if (rawLine.includes(',')) {
            const cells = rawLine.split(',').map(p => p.trim()).filter(Boolean);
            if (cells.length >= 6) {
                let rank = null;
                let startIdx = 0;
                const firstRankMatch = cells[0].match(/^#?(\d+)(?:st|nd|rd|th)?[.)]?$/i);
                if (firstRankMatch) {
                    rank = parseInt(firstRankMatch[1], 10);
                    startIdx = 1;
                }
                const remaining = cells.slice(startIdx);
                if (remaining.length >= 6) {
                    const teamName = remaining[0];
                    const statCells = remaining.slice(1).filter(c => /^[+-]?\d+$/.test(c));
                    if (teamName && statCells.length >= 5) {
                        const nums = statCells.map(n => parseInt(n, 10));
                        const stats = mapStandingNumbers(nums, headerOrder);
                        const isUs = isOurTeamInStandings(teamName, false);
                        parsedTeams.push({
                            ...normalizeStandingItem({
                                rank: rank || (parsedTeams.length + 1),
                                team: teamName,
                                name: teamName,
                                ...stats,
                                isUs
                            }, parsedTeams.length),
                            _origIdx: parsedTeams.length
                        });
                        continue;
                    }
                }
            }
        }

        // 3. Space-separated fallback: strip leading rank column ("1.", "1 ", "#1 ", "1st ")
        let line = rawLine;
        let rank = null;
        const rankMatch = line.match(/^#?(\d+)(?:st|nd|rd|th)?[.):\s]+/i);
        if (rankMatch) {
            rank = parseInt(rankMatch[1], 10);
            line = line.slice(rankMatch[0].length).trim();
        }

        const tokens = line.split(/\s+/);
        if (tokens.length < 6) continue;

        let statCount = 0;
        const expectedCount = headerOrder ? headerOrder.length : 0;
        if (expectedCount >= 5 && tokens.length >= expectedCount + 1 && tokens.slice(-expectedCount).every(t => /^[+-]?\d+$/.test(t))) {
            statCount = expectedCount;
        } else if (tokens.length >= 9 && tokens.slice(-8).every(t => /^[+-]?\d+$/.test(t))) {
            statCount = 8;
        } else if (tokens.length >= 8 && tokens.slice(-7).every(t => /^[+-]?\d+$/.test(t))) {
            statCount = 7;
        } else if (tokens.length >= 7 && tokens.slice(-6).every(t => /^[+-]?\d+$/.test(t))) {
            statCount = 6;
        } else if (tokens.length >= 6 && tokens.slice(-5).every(t => /^[+-]?\d+$/.test(t))) {
            statCount = 5;
        }
        if (!statCount) continue;

        const teamName = tokens.slice(0, tokens.length - statCount).join(' ').trim();
        if (!teamName) continue;
        const nums = tokens.slice(-statCount).map(n => parseInt(n, 10));
        const stats = mapStandingNumbers(nums, headerOrder);
        const isUs = isOurTeamInStandings(teamName, false);

        parsedTeams.push({
            ...normalizeStandingItem({
                rank: rank || (parsedTeams.length + 1),
                team: teamName,
                name: teamName,
                ...stats,
                isUs
            }, parsedTeams.length),
            _origIdx: parsedTeams.length
        });
    }

    return parsedTeams
        .sort(compareByRank)
        .map(({ _origIdx, ...item }) => item);
}

export function handlePasteStandingsText() {
    const textarea = document.getElementById('cmsa-paste-textarea');
    const statusEl = document.getElementById('ai-scanner-status');
    const text = textarea?.value || '';

    if (!text.trim()) {
        if (statusEl) {
            statusEl.innerHTML = `<div class="text-xs text-rose-400 font-semibold py-1">Please paste text from CMSA standings first.</div>`;
        }
        return;
    }

    const parsed = parseCmsaTextTable(text);
    if (!parsed || parsed.length === 0) {
        if (statusEl) {
            statusEl.innerHTML = `
                <div class="text-xs text-rose-400 font-semibold py-1">
                    Could not identify teams in pasted text. Format rows as: "1. Blizzard Alliance 14 Boys 2 2 0 0 6 11 4 7"
                </div>
            `;
        }
        return;
    }

    pendingScannedStandings = parsed;
    renderPendingStandingsPreview(parsed, 'Pasted Text');
}

export function syncOfficialCmsaStandings() {
    if (initialLeagueStandings.length === 0) {
        const activeConfig = getActiveTeamConfig();
        const statusEl = document.getElementById('ai-scanner-status');
        if (statusEl) {
            statusEl.innerHTML = `<div class="text-xs text-amber-300 font-semibold py-1">No built-in seed table is configured for ${activeConfig.name} (${activeConfig.division}). Paste your CMSA division table below or add teams manually.</div>`;
        }
        return;
    }
    pendingScannedStandings = initialLeagueStandings.map((t, idx) => normalizeStandingItem(t, idx));
    renderPendingStandingsPreview(pendingScannedStandings, 'Official CMSA Table');
}

export async function handleStandingsScreenshotUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const statusEl = document.getElementById('ai-scanner-status');
    const previewContainer = document.getElementById('ai-scanned-preview');
    const applyBtn = document.getElementById('btn-apply-ai-standings');

    if (applyBtn) applyBtn.classList.add('hidden');
    if (previewContainer) {
        previewContainer.classList.add('hidden');
        previewContainer.innerHTML = '';
    }

    if (statusEl) {
        statusEl.innerHTML = `
            <div class="flex items-center space-x-2 text-blue-400 font-semibold py-1">
                <span class="inline-block w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></span>
                <span>Reading image & parsing table with Gemini AI...</span>
            </div>
        `;
    }

    try {
        const reader = new FileReader();
        const base64Promise = new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
        });
        reader.readAsDataURL(file);
        const dataUrl = await base64Promise;

        let response;
        try {
            response = await fetch('/api/parse-standings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageBase64: dataUrl,
                    mimeType: file.type || 'image/jpeg'
                })
            });
        } catch (netErr) {
            throw new Error('Network request failed: ' + (netErr?.message || 'Check your internet connection.'));
        }

        const contentType = response.headers?.get('content-type') || '';
        // If deployed to GitHub Pages or static host, /api/parse-standings returns 404 HTML
        if (!response.ok || !contentType.includes('application/json')) {
            const rawBody = await response.text();
            if (rawBody.trim().startsWith('<') || response.status === 404) {
                throw new Error('Image parsing requires a Node.js backend server, which is not available on static GitHub Pages. Please use "📋 Paste CMSA Table" or "⚡ Sync Official CMSA Table" below to update instantly!');
            }
            throw new Error(`Server returned HTTP ${response.status}: ${rawBody.slice(0, 100)}`);
        }

        const data = await response.json();
        if (!data.success || !Array.isArray(data.standings)) {
            throw new Error(data.error || 'Failed to extract standings from screenshot.');
        }

        pendingScannedStandings = data.standings.map((t, idx) => normalizeStandingItem(t, idx));
        renderPendingStandingsPreview(pendingScannedStandings, 'CMSA Screenshot');
    } catch (err) {
        console.error('AI Standings extraction error:', err);
        if (statusEl) {
            statusEl.innerHTML = `
                <div class="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300 space-y-1 my-1">
                    <div class="font-bold flex items-center space-x-1.5 text-rose-200">
                        <span>✕</span> <span>Standings Photo Parser Notice:</span>
                    </div>
                    <p class="text-[11px] leading-relaxed">${err.message || 'Error parsing table from image.'}</p>
                    <div class="pt-1.5 flex flex-wrap gap-2">
                        <button type="button" onclick="window.syncOfficialCmsaStandings()" class="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-bold text-[10px] shadow">⚡ Sync Official CMSA Table Now</button>
                        <button type="button" onclick="document.getElementById('cmsa-paste-container')?.classList.toggle('hidden')" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-[10px] border border-zinc-600">📋 Paste CMSA Text</button>
                    </div>
                </div>
            `;
        }
    }
}

export function confirmApplyAiStandings(matchState, scheduleEvents, onUpdate) {
    if (pendingScannedStandings && pendingScannedStandings.length > 0) {
        leagueStandings = pendingScannedStandings
            .map((t, idx) => ({ ...normalizeStandingItem(t, idx), _origIdx: idx }))
            .sort(compareByRank)
            .map(({ _origIdx, ...t }) => t);
        saveLeagueStandings(matchState, scheduleEvents);
        pendingScannedStandings = null;
        closeEditStandingsModal();
        if (typeof onUpdate === 'function') onUpdate();
    }
}

// Helper: Check if a position string qualifies as Goalkeeper or Defense
export function isDefenderOrGK(position) {
    if (!position || typeof position !== 'string') return false;
    const p = position.toLowerCase();
    return p.includes('goalkeeper') || p.includes('gk') || p.includes('defense') || p.includes('defender');
}

// Helper: Calculate total Clean Sheets won by the team (a win for us with 0 goals against)
export function getCleanSheetCount(matchState) {
    let cleanSheetWins = 0;
    (matchState?.history || []).forEach(m => {
        const us = Number(m.scoreUs ?? 0);
        const them = Number(m.scoreThem ?? 0);
        if (us > them && them === 0) {
            cleanSheetWins++;
        }
    });
    if (matchState?.isFinal || matchState?.period === 'Full Time') {
        const us = Number(matchState.scoreUs ?? 0);
        const them = Number(matchState.scoreThem ?? 0);
        if (us > them && them === 0) {
            cleanSheetWins++;
        }
    }
    return cleanSheetWins;
}

// Leaderboard Logic
export function renderLeaderboard(matchState) {
    const bootContainer = document.getElementById('leaderboard-golden-boot');
    const playContainer = document.getElementById('leaderboard-playmakers');
    const stopContainer = document.getElementById('leaderboard-defenders');
    const cleanSheetContainer = document.getElementById('leaderboard-clean-sheets');
    const motmContainer = document.getElementById('leaderboard-motm');

    const cleanSheetWins = getCleanSheetCount(matchState);

    const isDefensiveEvent = (e) => {
        if (!e) return false;
        if (e.type === 'defense' || e.type === 'stop' || e.type === 'save' || e.type === 'clearance') return true;
        if (e.action && typeof e.action === 'string') {
            const a = e.action.toLowerCase();
            return a.includes('clearance') || a.includes('stop') || a.includes('save') || a.includes('block') || a.includes('tackle');
        }
        return false;
    };

    const matchesPlayer = (e, p) => {
        if (!e || !p) return false;
        const j = e.playerJersey ?? e.jersey ?? e.defenderJersey;
        if (j !== undefined && j !== null && Number(j) === Number(p.jersey)) return true;
        if (e.playerName && typeof e.playerName === 'string') {
            const en = e.playerName.toLowerCase();
            const pn = p.name.toLowerCase();
            if (en.includes(pn) || pn.includes(en) || en.includes(pn.split(' ')[0])) return true;
        }
        return false;
    };

    const matchesScorer = (e, p) => {
        if (!e || e.type !== 'goal') return false;
        if (e.scorerJersey !== null && e.scorerJersey !== undefined && Number(e.scorerJersey) === Number(p.jersey)) return true;
        if (e.scorerName && typeof e.scorerName === 'string') {
            const sn = e.scorerName.toLowerCase();
            const pn = p.name.toLowerCase();
            if (sn.includes(pn) || pn.includes(sn)) return true;
        }
        return false;
    };

    const matchesAssist = (e, p) => {
        if (!e || e.type !== 'goal') return false;
        if (e.assistJersey !== null && e.assistJersey !== undefined && Number(e.assistJersey) === Number(p.jersey)) return true;
        if (e.assistName && typeof e.assistName === 'string') {
            const an = e.assistName.toLowerCase();
            const pn = p.name.toLowerCase();
            if (an.includes(pn) || pn.includes(an)) return true;
        }
        return false;
    };

    // Aggregate stats for all players (including active call-ups)
    const statsList = getAllRosterPlayers(matchState).map(p => {
        let goals = 0;
        let assists = 0;
        let stops = 0;
        let motms = 0;
        const defensiveHighlights = [];

        // Current match events
        (matchState?.events || []).forEach(e => {
            if (matchesScorer(e, p)) goals++;
            if (matchesAssist(e, p)) assists++;
            if (isDefensiveEvent(e) && matchesPlayer(e, p)) {
                stops++;
                if (e.action) defensiveHighlights.push(e.action);
            }
        });

        // History matches
        (matchState?.history || []).forEach(m => {
            (m.events || []).forEach(e => {
                if (matchesScorer(e, p)) goals++;
                if (matchesAssist(e, p)) assists++;
                if (isDefensiveEvent(e) && matchesPlayer(e, p)) {
                    stops++;
                    if (e.action) defensiveHighlights.push(e.action);
                }
            });
            if (m.motmJersey !== null && m.motmJersey !== undefined && Number(m.motmJersey) === Number(p.jersey)) {
                motms++;
            } else if (m.motmName && typeof m.motmName === 'string' && m.motmName.toLowerCase().includes(p.name.toLowerCase())) {
                motms++;
            }
        });

        // Clean sheets: assigned to Goalkeepers and Defenders if the game ended as a win for us with 0 goals against
        const cleanSheets = isDefenderOrGK(p.position) ? cleanSheetWins : 0;

        return { 
            player: p, 
            goals, 
            assists, 
            stops, 
            cleanSheets, 
            motms, 
            defensiveHighlights: [...new Set(defensiveHighlights)] 
        };
    });

    // 1. Top Goal Scorers
    const topScorers = [...statsList].sort((a, b) => b.goals - a.goals);
    if (bootContainer) {
        bootContainer.innerHTML = topScorers.slice(0, 5).map((item, idx) => `
            <div class="flex items-center justify-between p-2.5 rounded-xl border ${idx === 0 && item.goals > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-zinc-900 border-zinc-800'}">
                <div class="flex items-center space-x-2.5">
                    <span class="w-5 text-center text-xs font-black ${idx === 0 && item.goals > 0 ? 'text-amber-400' : 'text-zinc-500'}">#${idx + 1}</span>
                    <span class="w-6 h-6 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold text-[10px]">${item.player.jersey}</span>
                    <span class="text-xs font-bold text-white">${item.player.name}</span>
                </div>
                <span class="text-sm font-extrabold text-amber-400 font-mono">${item.goals} <span class="text-[10px] text-zinc-500 font-normal">G</span></span>
            </div>
        `).join('');
    }

    // 2. Top Assist Providers
    const topAssists = [...statsList].sort((a, b) => b.assists - a.assists);
    if (playContainer) {
        playContainer.innerHTML = topAssists.slice(0, 5).map((item, idx) => `
            <div class="flex items-center justify-between p-2.5 rounded-xl border ${idx === 0 && item.assists > 0 ? 'bg-blue-500/10 border-blue-500/30' : 'bg-zinc-900 border-zinc-800'}">
                <div class="flex items-center space-x-2.5">
                    <span class="w-5 text-center text-xs font-black ${idx === 0 && item.assists > 0 ? 'text-blue-400' : 'text-zinc-500'}">#${idx + 1}</span>
                    <span class="w-6 h-6 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold text-[10px]">${item.player.jersey}</span>
                    <span class="text-xs font-bold text-white">${item.player.name}</span>
                </div>
                <span class="text-sm font-extrabold text-blue-400 font-mono">${item.assists} <span class="text-[10px] text-zinc-500 font-normal">A</span></span>
            </div>
        `).join('');
    }

    // 3. Top Defensive Heroics & Saves (Shows Logan's goalline clearance & top stops)
    const topStops = [...statsList]
        .sort((a, b) => {
            if (b.stops !== a.stops) return b.stops - a.stops;
            // Prioritize defenders if stops are tied
            if (isDefenderOrGK(b.player.position) && !isDefenderOrGK(a.player.position)) return 1;
            if (!isDefenderOrGK(b.player.position) && isDefenderOrGK(a.player.position)) return -1;
            return a.player.jersey - b.player.jersey;
        });

    if (stopContainer) {
        stopContainer.innerHTML = topStops.slice(0, 6).map((item, idx) => {
            const hasStops = item.stops > 0;
            const highlightText = item.defensiveHighlights.length > 0 
                ? item.defensiveHighlights.join(', ') 
                : (isDefenderOrGK(item.player.position) ? 'Defensive Anchor' : '');

            return `
                <div class="flex items-center justify-between p-2.5 rounded-xl border ${hasStops ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-zinc-900 border-zinc-800'}">
                    <div class="flex items-center space-x-2.5">
                        <span class="w-5 text-center text-xs font-black ${hasStops ? 'text-emerald-400' : 'text-zinc-500'}">${hasStops ? '🧤' : `#${idx + 1}`}</span>
                        <span class="w-6 h-6 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold text-[10px]">${item.player.jersey}</span>
                        <div>
                            <span class="text-xs font-bold text-white block">${item.player.name}</span>
                            ${highlightText ? `<span class="text-[10px] text-emerald-400 font-semibold block">${highlightText}</span>` : `<span class="text-[10px] text-zinc-500 block">${item.player.position}</span>`}
                        </div>
                    </div>
                    <span class="text-sm font-extrabold ${hasStops ? 'text-emerald-400' : 'text-zinc-500'} font-mono">${item.stops} <span class="text-[10px] text-zinc-500 font-normal">Stops</span></span>
                </div>
            `;
        }).join('');
    }

    // 4. Clean Sheets (Assigned to anyone with Goalkeeper, GK, or Defense as position on clean sheet wins)
    const cleanSheetList = [...statsList]
        .filter(item => isDefenderOrGK(item.player.position))
        .sort((a, b) => {
            if (b.cleanSheets !== a.cleanSheets) return b.cleanSheets - a.cleanSheets;
            return a.player.jersey - b.player.jersey;
        });

    if (cleanSheetContainer) {
        cleanSheetContainer.innerHTML = cleanSheetList.map((item) => {
            const hasCS = item.cleanSheets > 0;
            return `
                <div class="flex items-center justify-between p-2.5 rounded-xl border ${hasCS ? 'bg-teal-500/10 border-teal-500/30' : 'bg-zinc-900 border-zinc-800'}">
                    <div class="flex items-center space-x-2.5">
                        <span class="w-5 text-center text-xs font-black ${hasCS ? 'text-teal-300' : 'text-zinc-600'}">🛡️</span>
                        <span class="w-6 h-6 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold text-[10px]">${item.player.jersey}</span>
                        <div>
                            <span class="text-xs font-bold text-white block">${item.player.name}</span>
                            <span class="text-[10px] text-zinc-400 font-semibold">${item.player.position}</span>
                        </div>
                    </div>
                    <span class="text-sm font-extrabold ${hasCS ? 'text-teal-300' : 'text-zinc-500'} font-mono">
                        ${item.cleanSheets} <span class="text-[10px] text-zinc-500 font-normal">CS</span>
                    </span>
                </div>
            `;
        }).join('');
    }

    // 5. Man of the Match Honours
    const motmWinners = [...statsList].filter(item => item.motms > 0).sort((a, b) => b.motms - a.motms);
    if (motmContainer) {
        if (motmWinners.length === 0) {
            motmContainer.innerHTML = `<div class="p-3 text-center text-xs text-zinc-500 italic">No Man of the Match honours awarded yet.</div>`;
        } else {
            motmContainer.innerHTML = motmWinners.map((item, idx) => `
                <div class="flex items-center justify-between p-2.5 rounded-xl border bg-amber-500/10 border-amber-500/30">
                    <div class="flex items-center space-x-2.5">
                        <span class="w-5 text-center text-xs font-black text-amber-400">⭐</span>
                        <span class="w-6 h-6 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold text-[10px]">${item.player.jersey}</span>
                        <div>
                            <span class="text-xs font-bold text-white block">${item.player.name}</span>
                            <span class="text-[10px] text-zinc-400 block">${item.player.position}</span>
                        </div>
                    </div>
                    <span class="text-sm font-extrabold text-amber-400 font-mono">${item.motms} <span class="text-[10px] text-zinc-400 font-normal">MOTM</span></span>
                </div>
            `).join('');
        }
    }
}
