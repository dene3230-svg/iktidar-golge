import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Crosshair,
  FastForward,
  Play,
  Shield,
  Swords,
} from 'lucide-react';
import {
  BATTLE_COLS,
  BATTLE_ROWS,
  TERRAIN_META,
  WAR_UNIT_CATALOG,
  WAR_UNIT_ORDER,
  attackBattleDetachment,
  computeArmyDisplayStrength,
  computeArmyPower,
  executeAiTurnForSide,
  formatExactNumber,
  formatStrengthCompact,
  getAttackableTargetIds,
  getDetachmentAttackRange,
  getReachableCells,
  moveBattleDetachment,
  startSideTurn,
} from '../game/warfareEngine';
import { CountryFlag, getFlagDataUrl } from './CountryFlag';
import type {
  BattleDetachment,
  BattleStrikeLog,
  BattleTerrainType,
  CountryData,
  TacticalBattleState,
} from '../types/game';

interface TacticalBattlefieldModalProps {
  initialBattle: TacticalBattleState;
  playerCountry: CountryData;
  enemyCountry: CountryData;
  onBattleComplete: (finalBattle: TacticalBattleState) => void;
}

interface VisualTracer {
  id: string;
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  color: string;
  createdAt: number;
  durationMs: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTerrainTile(
  ctx: CanvasRenderingContext2D,
  terrain: BattleTerrainType,
  x: number,
  y: number,
  w: number,
  h: number,
  col: number,
  row: number
) {
  // Base earth/water fill with subtle checkerboard tone variance
  const shade = (col + row) % 2 === 0 ? 0 : 1;
  if (terrain === 'plain') {
    ctx.fillStyle = shade ? '#3b5732' : '#405e36';
    ctx.fillRect(x, y, w, h);
  } else if (terrain === 'hill') {
    ctx.fillStyle = shade ? '#5d6b3b' : '#657441';
    ctx.fillRect(x, y, w, h);
    // Contour hill rings
    ctx.strokeStyle = 'rgba(218, 224, 170, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.52, w * 0.34, h * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.48, w * 0.2, h * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (terrain === 'forest') {
    ctx.fillStyle = shade ? '#2c472b' : '#314f2f';
    ctx.fillRect(x, y, w, h);
    // Stylized pine trees cluster
    const trees = [
      [0.28, 0.34],
      [0.64, 0.3],
      [0.44, 0.6],
      [0.74, 0.64],
      [0.24, 0.68],
    ];
    for (const [tx, ty] of trees) {
      const cx = x + w * tx;
      const cy = y + h * ty;
      ctx.fillStyle = '#19311a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.14);
      ctx.lineTo(cx + w * 0.08, cy + h * 0.08);
      ctx.lineTo(cx - w * 0.08, cy + h * 0.08);
      ctx.closePath();
      ctx.fill();
    }
  } else if (terrain === 'river') {
    ctx.fillStyle = '#1b5f8c';
    ctx.fillRect(x, y, w, h);
    // Riverbanks & flow lines
    ctx.fillStyle = 'rgba(92, 118, 72, 0.72)';
    ctx.fillRect(x, y, w * 0.1, h);
    ctx.fillRect(x + w * 0.9, y, w * 0.1, h);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.36, y + h * 0.15);
    ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.5, x + w * 0.34, y + h * 0.85);
    ctx.moveTo(x + w * 0.66, y + h * 0.2);
    ctx.quadraticCurveTo(x + w * 0.56, y + h * 0.55, x + w * 0.68, y + h * 0.88);
    ctx.stroke();
  } else if (terrain === 'bridge') {
    ctx.fillStyle = '#1b5f8c';
    ctx.fillRect(x, y, w, h);
    // Roadway bridge planks spanning river horizontally
    const bh = h * 0.56;
    const by = y + (h - bh) * 0.5;
    ctx.fillStyle = '#8b7b63';
    ctx.fillRect(x, by, w, bh);
    ctx.fillStyle = '#5c4f3d';
    ctx.fillRect(x, by, w, 4);
    ctx.fillRect(x, by + bh - 4, w, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h * 0.5);
    ctx.lineTo(x + w - 4, y + h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (terrain === 'coast') {
    ctx.fillStyle = shade ? '#0f3c63' : '#12446e';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + h * 0.42);
    ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.34, x + w * 0.52, y + h * 0.42);
    ctx.moveTo(x + w * 0.48, y + h * 0.68);
    ctx.quadraticCurveTo(x + w * 0.65, y + h * 0.6, x + w * 0.82, y + h * 0.68);
    ctx.stroke();
  }

  // Crisp subtle tactical grid line
  ctx.strokeStyle = 'rgba(8, 16, 28, 0.38)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Terrain bonus tag on Hills / Forests / Bridges
  if (terrain === 'hill' || terrain === 'forest' || terrain === 'bridge') {
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const tag = terrain === 'hill' ? 'TEPE +25%' : terrain === 'forest' ? 'ORMAN +18%' : 'KÖPRÜ';
    ctx.fillText(tag, x + 5, y + 4);
  }
}

function drawDetachmentUnitSilhouettes(
  ctx: CanvasRenderingContext2D,
  det: BattleDetachment,
  cx: number,
  cy: number,
  tileW: number,
  tileH: number
) {
  const f = det.forces;
  const dir = det.side === 'player' ? 1 : -1;
  const accent = det.side === 'player' ? '#e0f2fe' : '#ffe4e6';
  const darkMetal = det.side === 'player' ? '#1e3a5f' : '#581c2b';

  ctx.save();
  ctx.translate(cx, cy - tileH * 0.04);

  // Tank / APC silhouette
  if (f.tanks > 0 || f.apc > 0) {
    ctx.fillStyle = darkMetal;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    // Hull
    drawRoundedRect(ctx, -18, 2, 34, 10, 3);
    ctx.fill();
    ctx.stroke();
    // Turret
    drawRoundedRect(ctx, -8, -5, 16, 8, 2);
    ctx.fill();
    ctx.stroke();
    // Cannon barrel
    ctx.beginPath();
    ctx.moveTo(dir * 6, -1.5);
    ctx.lineTo(dir * 24, -3);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (f.warships > 0 || f.submarines > 0) {
    // Warship hull
    ctx.fillStyle = darkMetal;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.lineTo(22, 6);
    ctx.lineTo(16, 13);
    ctx.lineTo(-16, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-8, -3, 14, 9);
    ctx.strokeRect(-8, -3, 14, 9);
  } else {
    // Infantry squad silhouettes
    const offsets = [-12, 0, 12];
    for (const ox of offsets) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(ox, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ox - 2.6, 0, 5.2, 11);
    }
  }

  // Mini aircraft / helicopter emblem above if air support present
  if (f.bombers > 0 || f.helicopters > 0) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(dir * 16, -15);
    ctx.lineTo(dir * 4, -19);
    ctx.lineTo(dir * 7, -15);
    ctx.lineTo(dir * 4, -11);
    ctx.closePath();
    ctx.fill();
  }

  // Artillery star mark if artillery present
  if (f.artillery > 0) {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-dir * 16, -12);
    ctx.lineTo(-dir * 7, -18);
    ctx.stroke();
  }

  ctx.restore();
  void tileW;
}

export const TacticalBattlefieldModal: React.FC<TacticalBattlefieldModalProps> = ({
  initialBattle,
  playerCountry,
  enemyCountry,
  onBattleComplete,
}) => {
  const [battle, setBattle] = useState<TacticalBattleState>(initialBattle);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => initialBattle.detachments.find((d) => d.side === 'player' && !d.eliminated)?.id ?? null
  );
  const [autoCommander, setAutoCommander] = useState(false);
  const [fastForward, setFastForward] = useState(false);
  const [recentStrike, setRecentStrike] = useState<BattleStrikeLog | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tracersRef = useRef<VisualTracer[]>([]);
  const completedRef = useRef(false);
  const flagsRef = useRef<{ player: HTMLImageElement | null; enemy: HTMLImageElement | null }>({
    player: null,
    enemy: null,
  });

  // Load SVG country flags for crisp detachment tags on canvas
  useEffect(() => {
    const pImg = new Image();
    pImg.src = getFlagDataUrl(playerCountry.iso2);
    const eImg = new Image();
    eImg.src = getFlagDataUrl(enemyCountry.iso2);
    flagsRef.current = { player: pImg, enemy: eImg };
  }, [playerCountry.iso2, enemyCountry.iso2]);

  const addTracerFromStrike = useCallback((log: BattleStrikeLog, state: TacticalBattleState) => {
    const atk = state.detachments.find((d) => d.id === log.attackerId);
    const def = state.detachments.find((d) => d.id === log.targetId);
    if (!atk || !def) return;
    tracersRef.current.push({
      id: log.id,
      fromCol: atk.col,
      fromRow: atk.row,
      toCol: def.col,
      toRow: def.row,
      color: log.attackerSide === 'player' ? '#38bdf8' : '#fb7185',
      createdAt: performance.now(),
      durationMs: 650,
    });
  }, []);

  // Automatically notify parent once a winner is decided (brief pause so player sees final hit)
  useEffect(() => {
    if (!battle.winner || completedRef.current) return;
    completedRef.current = true;
    const timer = window.setTimeout(() => {
      onBattleComplete(battle);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [battle, onBattleComplete]);

  // Derived totals for Top VS bar
  const { playerTotalStr, enemyTotalStr, playerPct } = useMemo(() => {
    let pStr = 0;
    let eStr = 0;
    let pPow = 0;
    let ePow = 0;
    for (const d of battle.detachments) {
      if (d.eliminated) continue;
      const s = computeArmyDisplayStrength(d.forces);
      const pw = computeArmyPower(d.forces);
      if (d.side === 'player') {
        pStr += s;
        pPow += pw;
      } else {
        eStr += s;
        ePow += pw;
      }
    }
    const tot = Math.max(1, pPow + ePow);
    return {
      playerTotalStr: pStr,
      enemyTotalStr: eStr,
      playerPct: Math.max(4, Math.min(96, Math.round((pPow / tot) * 100))),
    };
  }, [battle.detachments]);

  const selectedDet = useMemo(
    () =>
      selectedId
        ? battle.detachments.find((d) => d.id === selectedId && !d.eliminated) ?? null
        : null,
    [battle.detachments, selectedId]
  );

  const reachableCells = useMemo(() => {
    if (!selectedDet || selectedDet.side !== 'player' || battle.activeSide !== 'player') return [];
    return getReachableCells(battle, selectedDet.id);
  }, [battle, selectedDet]);

  const attackableIds = useMemo(() => {
    if (!selectedDet || selectedDet.side !== 'player' || battle.activeSide !== 'player') return [];
    return getAttackableTargetIds(battle, selectedDet.id);
  }, [battle, selectedDet]);

  // Trigger Enemy AI turn automatically whenever activeSide === 'enemy'
  useEffect(() => {
    if (battle.winner || battle.activeSide !== 'enemy') return;
    const delay = fastForward || autoCommander ? 220 : 580;
    const timer = window.setTimeout(() => {
      setBattle((prev) => {
        if (prev.winner || prev.activeSide !== 'enemy') return prev;
        const aiRes = executeAiTurnForSide(prev, 'enemy');
        for (const s of aiRes.actions) {
          addTracerFromStrike(s, aiRes.next);
        }
        if (aiRes.actions.length > 0) {
          setRecentStrike(aiRes.actions[aiRes.actions.length - 1]);
        }
        if (aiRes.next.winner) return aiRes.next;
        return startSideTurn(aiRes.next, 'player');
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [battle.activeSide, battle.winner, fastForward, autoCommander, addTracerFromStrike]);

  // Auto-Commander / Fast-Forward player turn driver
  useEffect(() => {
    if (battle.winner || battle.activeSide !== 'player') return;
    if (!autoCommander && !fastForward) return;
    const timer = window.setTimeout(() => {
      setBattle((prev) => {
        if (prev.winner || prev.activeSide !== 'player') return prev;
        const aiRes = executeAiTurnForSide(prev, 'player');
        for (const s of aiRes.actions) {
          addTracerFromStrike(s, aiRes.next);
        }
        if (aiRes.actions.length > 0) {
          setRecentStrike(aiRes.actions[aiRes.actions.length - 1]);
        }
        if (aiRes.next.winner) return aiRes.next;
        return startSideTurn(aiRes.next, 'enemy');
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [battle.activeSide, battle.winner, autoCommander, fastForward, addTracerFromStrike]);

  const handleEndPlayerTurn = () => {
    if (battle.winner || battle.activeSide !== 'player') return;
    setBattle((prev) => startSideTurn(prev, 'enemy'));
  };

  // Canvas pointer click -> select detachment, move to blue tile, or attack red crosshair enemy
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (battle.winner || battle.activeSide !== 'player' || autoCommander) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const col = Math.floor((x / rect.width) * BATTLE_COLS);
    const row = Math.floor((y / rect.height) * BATTLE_ROWS);
    if (col < 0 || col >= BATTLE_COLS || row < 0 || row >= BATTLE_ROWS) return;

    const clickedUnit = battle.detachments.find(
      (d) => !d.eliminated && d.col === col && d.row === row
    );

    // 1. Clicking an enemy unit in attackableIds -> FIRE!
    if (clickedUnit && clickedUnit.side === 'enemy' && selectedDet && attackableIds.includes(clickedUnit.id)) {
      const res = attackBattleDetachment(battle, selectedDet.id, clickedUnit.id);
      if (res.strikeLog) {
        addTracerFromStrike(res.strikeLog, res.next);
        setRecentStrike(res.strikeLog);
      }
      setBattle(res.next);
      return;
    }

    // 2. Clicking one of our own detachments -> select it
    if (clickedUnit && clickedUnit.side === 'player') {
      setSelectedId(clickedUnit.id);
      return;
    }

    // 3. Clicking a highlighted blue reachable tile -> MOVE!
    if (
      selectedDet &&
      selectedDet.side === 'player' &&
      reachableCells.some((c) => c.col === col && c.row === row)
    ) {
      const moved = moveBattleDetachment(battle, selectedDet.id, col, row);
      setBattle(moved);
      return;
    }
  };

  // High-FPS 2D Canvas Render Loop
  useEffect(() => {
    let rafId = 0;

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(220, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const tileW = width / BATTLE_COLS;
      const tileH = height / BATTLE_ROWS;

      // 1. Draw 10x6 Terrain Grid
      for (let r = 0; r < BATTLE_ROWS; r++) {
        for (let c = 0; c < BATTLE_COLS; c++) {
          drawTerrainTile(ctx, battle.grid[r][c], c * tileW, r * tileH, tileW, tileH, c, r);
        }
      }

      // 2. Highlight Reachable Movement Tiles (Translucent Sky Blue)
      for (const cell of reachableCells) {
        const x = cell.col * tileW;
        const y = cell.row * tileH;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, tileW - 4, tileH - 4);
      }

      // 3. Draw Active Detachments (Player Left, Enemy Right)
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      for (const det of battle.detachments) {
        if (det.eliminated) continue;
        const x = det.col * tileW;
        const y = det.row * tileH;
        const cx = x + tileW * 0.5;
        const cy = y + tileH * 0.5;
        const isSel = det.id === selectedId;
        const isTargetable = attackableIds.includes(det.id);
        const isPlayer = det.side === 'player';

        // Unit tile glow & base frame
        ctx.save();
        const pad = 5;
        drawRoundedRect(ctx, x + pad, y + pad, tileW - pad * 2, tileH - pad * 2, 7);
        ctx.fillStyle = isPlayer
          ? isSel
            ? 'rgba(14, 52, 92, 0.9)'
            : 'rgba(11, 27, 50, 0.84)'
          : 'rgba(62, 14, 24, 0.86)';
        ctx.fill();

        ctx.strokeStyle = isTargetable
          ? '#fb7185'
          : isSel
            ? '#38bdf8'
            : isPlayer
              ? 'rgba(56, 189, 248, 0.65)'
              : 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = isSel || isTargetable ? 2.6 : 1.5;
        ctx.stroke();

        // Flag chip top-left inside tile
        const flagImg = isPlayer ? flagsRef.current.player : flagsRef.current.enemy;
        if (flagImg && flagImg.complete && flagImg.naturalWidth > 0) {
          ctx.drawImage(flagImg, x + pad + 4, y + pad + 4, 18, 12);
        }

        // Detachment title top-right
        ctx.font = '700 9.5px "Manrope", sans-serif';
        ctx.fillStyle = isPlayer ? '#bae6fd' : '#fecdd3';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(det.name, x + tileW - pad - 5, y + pad + 4);

        // Unit Silhouettes in center
        drawDetachmentUnitSilhouettes(ctx, det, cx, cy + 2, tileW, tileH);

        // Bottom Strength + Action status strip
        const strLabel = formatStrengthCompact(computeArmyDisplayStrength(det.forces));
        const barW = tileW - pad * 2 - 8;
        const barY = y + tileH - pad - 18;
        drawRoundedRect(ctx, x + pad + 4, barY, barW, 14, 3);
        ctx.fillStyle = 'rgba(6, 11, 20, 0.88)';
        ctx.fill();

        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(strLabel, cx, barY + 7.5);

        // Readiness dots on player units (Move + Attack)
        if (isPlayer && battle.activeSide === 'player') {
          ctx.fillStyle = det.hasMoved ? 'rgba(100,116,139,0.5)' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(x + pad + 10, barY + 7, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = det.hasAttacked ? 'rgba(100,116,139,0.5)' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(x + tileW - pad - 10, barY + 7, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Red Crosshair Target Reticle when attackable!
        if (isTargetable) {
          const rad = Math.min(tileW, tileH) * (0.31 + pulse * 0.04);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.95)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx - rad - 5, cy);
          ctx.lineTo(cx - rad + 6, cy);
          ctx.moveTo(cx + rad - 6, cy);
          ctx.lineTo(cx + rad + 5, cy);
          ctx.moveTo(cx, cy - rad - 5);
          ctx.lineTo(cx, cy - rad + 6);
          ctx.moveTo(cx, cy + rad - 6);
          ctx.lineTo(cx, cy + rad + 5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Animated Gunfire / Artillery / Missile Tracers & Impact Explosions
      const aliveTracers: VisualTracer[] = [];
      for (const tr of tracersRef.current) {
        const age = now - tr.createdAt;
        if (age > tr.durationMs) continue;
        aliveTracers.push(tr);
        const t = Math.max(0, Math.min(1, age / tr.durationMs));
        const x0 = (tr.fromCol + 0.5) * tileW;
        const y0 = (tr.fromRow + 0.5) * tileH;
        const x2 = (tr.toCol + 0.5) * tileW;
        const y2 = (tr.toRow + 0.5) * tileH;
        const midX = (x0 + x2) * 0.5;
        const midY = Math.min(y0, y2) - 42;

        ctx.save();
        ctx.strokeStyle = tr.color;
        ctx.globalAlpha = Math.max(0.15, 1 - t * 0.75);
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(midX, midY, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Moving projectile spark
        const p = Math.min(1, t * 1.45);
        const u = 1 - p;
        const px = u * u * x0 + 2 * u * p * midX + p * p * x2;
        const py = u * u * y0 + 2 * u * p * midY + p * p * y2;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();

        // Impact blast rings
        if (t > 0.55) {
          const expT = (t - 0.55) / 0.45;
          ctx.beginPath();
          ctx.arc(x2, y2, 10 + expT * 36, 0, Math.PI * 2);
          ctx.strokeStyle = '#fb923c';
          ctx.globalAlpha = 1 - expT;
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(x2, y2, 6 + expT * 18, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.fill();
        }
        ctx.restore();
      }
      tracersRef.current = aliveTracers;

      ctx.restore();

      if (aliveTracers.length > 0 || attackableIds.length > 0) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    const onResize = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(draw);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [battle, selectedId, reachableCells, attackableIds]);

  const destroyedEntries = useMemo(() => {
    if (!recentStrike) return [];
    return WAR_UNIT_ORDER.filter((uid) => (recentStrike.destroyed[uid] ?? 0) > 0).map((uid) => ({
      id: uid,
      name: WAR_UNIT_CATALOG[uid].shortName,
      loss: recentStrike.destroyed[uid],
    }));
  }, [recentStrike]);

  return (
    <div
      data-testid="tactical-battlefield-modal"
      role="dialog"
      aria-modal="true"
      aria-label="2D Taktiksel Savaş Alanı"
      className="fixed inset-0 z-[70] flex flex-col bg-[#070d19] text-slate-100 select-none"
    >
      {/* TOP BAR: LIVE VS STRENGTH BAR + TURN + PHASE */}
      <header className="warroom-topbar flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <CountryFlag
            iso2={playerCountry.iso2}
            title={playerCountry.name}
            className="h-[30px] w-[46px] rounded-[3px] border border-[#38BDF8]/65"
          />
          <div className="leading-tight">
            <div className="font-display text-sm font-extrabold text-white">
              {playerCountry.name}
            </div>
            <div
              data-testid="battle-player-strength"
              className="font-mono-num text-xs font-extrabold text-[#38BDF8]"
            >
              {formatStrengthCompact(playerTotalStr)}
            </div>
          </div>
        </div>

        {/* Center VS Live Progress Bar */}
        <div className="flex-1 min-w-[240px] max-w-[460px] space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="font-mono-num text-sky-300">Tur {battle.turn}</span>
            <span
              data-testid="battle-phase-label"
              className={`font-display uppercase tracking-wider ${
                battle.activeSide === 'enemy' ? 'text-rose-300' : 'text-[#FDE047]'
              }`}
            >
              {battle.winner
                ? battle.winner === 'player'
                  ? 'ZAFER KAZANILDI!'
                  : 'MUHAREBE SONA ERDİ'
                : battle.activeSide === 'enemy'
                  ? 'Rakibin hamlesi...'
                  : autoCommander
                    ? 'Komutan Otomatik Yönetiyor...'
                    : 'Sizin Hamleniz'}
            </span>
            <span className="font-mono-num text-rose-300">
              {formatStrengthCompact(playerTotalStr)} VS {formatStrengthCompact(enemyTotalStr)}
            </span>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden rounded-[3px] bg-rose-600/85 border border-slate-700">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${playerPct}%` }}
            />
            <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/80" />
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-right">
          <div className="leading-tight">
            <div className="font-display text-sm font-extrabold text-white">
              {enemyCountry.name}
            </div>
            <div
              data-testid="battle-enemy-strength"
              className="font-mono-num text-xs font-extrabold text-rose-400"
            >
              {formatStrengthCompact(enemyTotalStr)}
            </div>
          </div>
          <CountryFlag
            iso2={enemyCountry.iso2}
            title={enemyCountry.name}
            className="h-[30px] w-[46px] rounded-[3px] border border-rose-500/65"
          />
        </div>
      </header>

      {/* CENTER FULLSCREEN 2D TACTICAL CANVAS */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden bg-[#1a2b1d]">
        <canvas
          ref={canvasRef}
          data-testid="tactical-battle-canvas"
          onClick={handleCanvasClick}
          className="block h-full w-full cursor-pointer"
        />

        {/* ENEMY TURN BANNER OVERLAY */}
        {battle.activeSide === 'enemy' && !battle.winner && (
          <div
            data-testid="enemy-turn-banner"
            className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-[6px] border border-rose-500/70 bg-rose-950/92 px-5 py-2 font-display text-sm font-extrabold tracking-wider text-rose-100 shadow-xl"
          >
            Rakibin hamlesi...
          </div>
        )}

        {/* FLOATING "YOK EDİLEN BİRİMLER" COMBAT NOTIFICATION */}
        {recentStrike && destroyedEntries.length > 0 && (
          <div
            data-testid="destroyed-units-toast"
            className="pointer-events-none absolute right-4 top-4 w-[256px] rounded-[6px] border border-amber-500/60 bg-[#0B111E]/95 p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#FDE047]">
              <span className="flex items-center gap-1.5">
                <Crosshair className="h-3.5 w-3.5 text-rose-400" />
                Yok edilen birimler
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">
                {recentStrike.terrainBonusLabel ?? 'Standart Arazi'}
              </span>
            </div>
            <div className="mt-1 text-[10.5px] text-slate-300">
              <strong className="text-white">{recentStrike.attackerName}</strong> →{' '}
              <strong className="text-rose-300">{recentStrike.targetName}</strong>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 font-mono-num text-[10.5px]">
              {destroyedEntries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-[3px] bg-slate-900/90 px-1.5 py-0.5"
                >
                  <span className="text-slate-300 truncate">{item.name}</span>
                  <span className="font-bold text-rose-400">-{formatExactNumber(item.loss)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM TACTICAL COMMAND BAR */}
      <footer className="warroom-topbar flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Selected Detachment Tactical Telemetry */}
        <div className="flex items-center gap-3 min-w-0">
          {selectedDet ? (
            <>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#38BDF8]/60 bg-sky-950/80 text-[#38BDF8]">
                <Shield className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                  <span>{selectedDet.name}</span>
                  <span className="font-mono-num text-[#38BDF8]">
                    {formatStrengthCompact(computeArmyDisplayStrength(selectedDet.forces))}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    Arazi: {TERRAIN_META[battle.grid[selectedDet.row][selectedDet.col]].label} ·
                    Menzil: {getDetachmentAttackRange(selectedDet, battle.grid[selectedDet.row][selectedDet.col])}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-400">
                  Mavi karelere tıklayarak ilerleyin, kırmızı hedefli düşmana tıklayarak ateş açın.
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400">
              Emir vermek için sol taraftaki müfrezelerinizden birine tıklayın.
            </div>
          )}
        </div>

        {/* Turn Controls: End Turn (▶), Fast Forward (>>), Auto Commander */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="battle-end-turn-btn"
            disabled={battle.activeSide !== 'player' || Boolean(battle.winner)}
            onClick={handleEndPlayerTurn}
            className="flex min-h-[42px] items-center gap-1.5 rounded-[6px] border border-emerald-400/75 bg-emerald-700 px-4 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Turu Bitir (▶)</span>
          </button>

          <button
            type="button"
            data-testid="battle-fast-forward-btn"
            disabled={Boolean(battle.winner)}
            onClick={() => setFastForward((prev) => !prev)}
            className={`flex min-h-[42px] items-center gap-1.5 rounded-[6px] border px-3.5 text-xs font-extrabold cursor-pointer transition-colors ${
              fastForward
                ? 'border-[#EAB308] bg-amber-600 text-slate-950'
                : 'border-amber-500/60 bg-amber-950/75 text-[#FDE047] hover:bg-amber-900'
            }`}
          >
            <FastForward className="h-4 w-4" />
            <span>{fastForward ? 'Hızlı İleri Sar (Açık)' : 'Hızlı İleri Sar (>>)'}</span>
          </button>

          <button
            type="button"
            data-testid="battle-auto-commander-btn"
            disabled={Boolean(battle.winner)}
            onClick={() => setAutoCommander((prev) => !prev)}
            className={`flex min-h-[42px] items-center gap-1.5 rounded-[6px] border px-3.5 text-xs font-extrabold cursor-pointer transition-colors ${
              autoCommander
                ? 'border-[#38BDF8] bg-sky-600 text-white'
                : 'border-[#38BDF8]/55 bg-sky-950/80 text-sky-200 hover:bg-sky-900'
            }`}
          >
            <Bot className="h-4 w-4" />
            <span>{autoCommander ? 'Komutan Devrede' : 'Komutana Devret (Otomatik)'}</span>
          </button>

          {battle.winner && (
            <button
              type="button"
              onClick={() => onBattleComplete(battle)}
              className="flex min-h-[42px] items-center gap-1.5 rounded-[6px] border border-white/50 bg-slate-800 px-4 text-xs font-extrabold text-white hover:bg-slate-700 cursor-pointer"
            >
              <Swords className="h-4 w-4" />
              <span>Sonuç Raporu</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
