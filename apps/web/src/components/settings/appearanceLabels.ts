import type {
  AccentColor,
  ChatWidth,
  InterfaceDensity,
  SurfaceStyle,
} from "@dacre/contracts/settings";
import { msg } from "gt-react";

export const CHAT_WIDTH_LABELS: Record<ChatWidth, string> = {
  comfortable: msg("Comfortable"),
  wide: msg("Wide"),
  full: msg("Full", { $context: "chat width" }),
};

export const DENSITY_LABELS: Record<InterfaceDensity, string> = {
  compact: msg("Compact", { $context: "interface density" }),
  default: msg("Default", { $context: "interface density" }),
  comfortable: msg("Comfortable", { $context: "interface density" }),
};

export const ACCENT_LABELS: Record<AccentColor, string> = {
  blue: msg("Blue"),
  teal: msg("Teal"),
  green: msg("Green"),
  amber: msg("Amber"),
  rose: msg("Rose", { $context: "accent color" }),
  violet: msg("Violet"),
  graphite: msg("Graphite"),
};

export const SURFACE_STYLE_LABELS: Record<SurfaceStyle, string> = {
  "gradient-rim": msg("Standard", { $context: "surface style" }),
  flat: msg("Flat", { $context: "surface style" }),
  "soft-gradient": msg("Soft", { $context: "surface style" }),
  "aqua-gloss-full": msg("Gloss", { $context: "surface style" }),
  "aqua-blue": msg("Accent gloss", { $context: "surface style" }),
  "gradient-rim-everywhere": msg("Outline", { $context: "surface style" }),
};
