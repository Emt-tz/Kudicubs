import 'package:flutter/material.dart';

/// Brand colours from Jefferson's colour guide (Cub Gold, Deep Plum, Warm Sand, Coral Flame). Text on yellow/orange is always [brown].
abstract final class Kc {
  // Brand
  static const yellow = Color(0xFFF9B249); // Sunshine Yellow: main buttons
  static const brown = Color(0xFF4B2831); // Mane Brown: headings, borders
  static const cream = Color(0xFFFBF8F4); // Warm Cream: backgrounds
  static const orange = Color(0xFFF15A29); // Adventure Orange: secondary buttons
  static const gold = Color(0xFFF9B249); // Golden Orange: coins
  static const softGold = Color(0xFFFDE4B0); // Kudi bubble, selected card
  static const peach = Color(0xFFFBE9D0); // Peach Cream: panels
  static const white = Color(0xFFFFFFFF);

  // Derived
  static const yellowPressed = Color(0xFFE0992F);
  static const orangePressed = Color(0xFFD94E1E);
  static const goldPressed = Color(0xFFE0992F);
  static const brown80 = Color(0xFF6E535A); // secondary text
  static const brown60 = Color(0xFF937E83); // locked / disabled (large only)
  static const creamShade = Color(0xFFEFE6DC); // trays
  static const peachShade = Color(0xFFECD5BD);

  // Feedback. The brand has no error colour: errors use brown on a peach
  // banner; [error] is only for small icons/text on cream or white.
  static const success = Color(0xFF007A1E);
  static const error = Color(0xFFB42318);

  // Spacing (px == dp) and radii
  static const s1 = 4.0, s2 = 8.0, s3 = 12.0, s4 = 16.0, s5 = 20.0, s6 = 24.0, s8 = 32.0;
  static const rSm = 8.0, rMd = 16.0, rLg = 24.0, rXl = 32.0, rPill = 999.0;

  // Sizes
  static const touchMin = 48.0;
  static const buttonHeight = 76.0; // 4-6 main button (design uses 76 everywhere)
  static const buttonHeightOlder = 64.0;
  static const border = 2.0;
  static const shadowDrop = 5.0;
}
