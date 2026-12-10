"use client";

import {
  BookOpen,
  Briefcase,
  Bus,
  CircleDot,
  Coffee,
  Dumbbell,
  Film,
  Home,
  Moon,
  MoreHorizontal,
  Receipt,
  ShoppingBag,
  Sofa,
  Users,
  Utensils,
} from "lucide-react";
import type { ActivityType, ExpenseCategory } from "@/types";

export function ActivityIcon({
  type,
  className = "h-4 w-4",
}: {
  type: ActivityType;
  className?: string;
}) {
  switch (type) {
    case "sleep":
      return <Moon className={className} />;
    case "study":
      return <BookOpen className={className} />;
    case "work":
      return <Briefcase className={className} />;
    case "meal":
      return <Utensils className={className} />;
    case "rest":
      return <Sofa className={className} />;
    case "outing":
      return <Users className={className} />;
    case "exercise":
      return <Dumbbell className={className} />;
    case "commute":
      return <Bus className={className} />;
    case "unassigned":
    default:
      return <CircleDot className={className} />;
  }
}

export function ExpenseCategoryIcon({
  category,
  className = "h-3.5 w-3.5",
}: {
  category: ExpenseCategory;
  className?: string;
}) {
  switch (category) {
    case "food":
      return <Utensils className={className} />;
    case "cafe":
      return <Coffee className={className} />;
    case "transport":
      return <Bus className={className} />;
    case "shopping":
      return <ShoppingBag className={className} />;
    case "culture":
      return <Film className={className} />;
    case "living":
      return <Home className={className} />;
    case "fixed":
      return <Receipt className={className} />;
    case "etc":
    default:
      return <MoreHorizontal className={className} />;
  }
}
