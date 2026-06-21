"use client";
/** Ingredients cut out of real photos. Coordinates are pixels in the 1000 x 1000 source files in public/ingredients. */
import { useId } from "react";

type Point = [number, number];
const n2 = (v: number) => Math.round(v * 100) / 100;
const oval = (cx: number, cy: number, rx: number, ry = rx, tilt = 0): Point[] =>
  Array.from({ length: 28 }, (_, i) => {
