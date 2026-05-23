import { useRef, useEffect, useCallback } from 'react';
import type { Stroke } from '../../types/game';

interface Point {
  x: number;
  y: number;
}

interface Props {
  strokes: Stroke[];
  liveStroke: Stroke | null;
  onStrokeAdd: (stroke: Stroke) => void;
  onStrokeUpdate: (stroke: Stroke) => void;
  color: string;
  brushSize: number;
  isActive: boolean;
}

export default function DrawingCanvas({ strokes, liveStroke, onStrokeAdd, onStrokeUpdate, color, brushSize, isActive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const currentPoints = useRef<Point[]>([]);
  const lastSentCount = useRef(0);
  const sendInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const colorRef = useRef(color);
  const sizeRef = useRef(brushSize);
  const onStrokeAddRef = useRef(onStrokeAdd);
  const onStrokeUpdateRef = useRef(onStrokeUpdate);

  colorRef.current = color;
  sizeRef.current = brushSize;
  onStrokeAddRef.current = onStrokeAdd;
  onStrokeUpdateRef.current = onStrokeUpdate;

  const getPos = useCallback((e: { clientX: number; clientY: number }): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }, []);

  const drawLine = useCallback((ctx: CanvasRenderingContext2D, from: Point, to: Point) => {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }, []);

  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length < 2) return;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < stroke.points.length; i++) {
      drawLine(ctx, stroke.points[i - 1], stroke.points[i]);
    }
  }, [drawLine]);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const stroke of strokes) {
      drawStroke(ctx, stroke);
    }

    if (liveStroke) {
      drawStroke(ctx, liveStroke);
    }
  }, [strokes, liveStroke, drawStroke]);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const w = parent.clientWidth;
    const h = parent.clientHeight;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      redrawAll();
    }
  }, [redrawAll]);

  useEffect(() => {
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [resize]);

  useEffect(() => {
    redrawAll();
  }, [redrawAll]);

  const sendCurrentStroke = useCallback(() => {
    if (currentPoints.current.length <= lastSentCount.current) return;
    lastSentCount.current = currentPoints.current.length;
    onStrokeUpdateRef.current({
      color: colorRef.current,
      width: sizeRef.current,
      points: [...currentPoints.current],
    });
  }, []);

  const startDrawing = useCallback((point: Point) => {
    if (!isActive) return;
    isDrawing.current = true;
    currentPoints.current = [{ x: point.x, y: point.y }];
    lastSentCount.current = 1;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = colorRef.current;
    ctx.lineWidth = sizeRef.current;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.arc(point.x, point.y, sizeRef.current / 2, 0, Math.PI * 2);
    ctx.fillStyle = colorRef.current;
    ctx.fill();

    sendInterval.current = setInterval(() => {
      sendCurrentStroke();
    }, 60);
  }, [isActive, sendCurrentStroke]);

  const continueDrawing = useCallback((point: Point) => {
    if (!isDrawing.current) return;
    const prev = currentPoints.current[currentPoints.current.length - 1];
    currentPoints.current.push({ x: point.x, y: point.y });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = colorRef.current;
    ctx.lineWidth = sizeRef.current;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawLine(ctx, prev, { x: point.x, y: point.y });
  }, [drawLine]);

  const endDrawing = useCallback(() => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    if (sendInterval.current) {
      clearInterval(sendInterval.current);
      sendInterval.current = null;
    }

    if (currentPoints.current.length > 0) {
      onStrokeAddRef.current({
        color: colorRef.current,
        width: sizeRef.current,
        points: [...currentPoints.current],
      });
    }
    currentPoints.current = [];
    lastSentCount.current = 0;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handlePointerDown = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      startDrawing(getPos(e));
    };

    const handlePointerMove = (e: PointerEvent) => {
      e.preventDefault();
      continueDrawing(getPos(e));
    };

    const handlePointerEnd = (e: PointerEvent) => {
      e.preventDefault();
      canvas.releasePointerCapture(e.pointerId);
      endDrawing();
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointerleave', handlePointerEnd);
    canvas.addEventListener('pointercancel', handlePointerEnd);
    canvas.style.touchAction = 'none';

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerEnd);
      canvas.removeEventListener('pointerleave', handlePointerEnd);
      canvas.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, [startDrawing, continueDrawing, endDrawing, getPos]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full block ${isActive ? 'cursor-crosshair' : 'cursor-default'}`}
    />
  );
}
