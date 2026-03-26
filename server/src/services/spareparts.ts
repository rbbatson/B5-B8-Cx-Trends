import Database from 'better-sqlite3';
import type { SparePartRecommendation, SparePartRule } from '../types/index.js';

export function generateRecommendations(db: Database.Database): SparePartRecommendation[] {
  const rules = db.prepare('SELECT * FROM spare_part_rules WHERE active = 1').all() as SparePartRule[];
  const recommendations: SparePartRecommendation[] = [];

  for (const rule of rules) {
    const pattern = `%${rule.issue_pattern}%`;

    let countQuery: string;
    let params: string[];

    if (rule.equipment_type) {
      countQuery = `
        SELECT COUNT(*) as cnt, COUNT(DISTINCT equipment_tag) as affected
        FROM issues
        WHERE equipment_type = ?
        AND (LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(issue_type) LIKE LOWER(?))
      `;
      params = [rule.equipment_type, pattern, pattern, pattern];
    } else {
      countQuery = `
        SELECT COUNT(*) as cnt, COUNT(DISTINCT equipment_tag) as affected
        FROM issues
        WHERE (LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(issue_type) LIKE LOWER(?))
      `;
      params = [pattern, pattern, pattern];
    }

    const result = db.prepare(countQuery).get(...params) as { cnt: number; affected: number } | undefined;
    if (!result) continue;

    if (result.cnt >= rule.min_occurrences) {
      recommendations.push({
        equipment_type: rule.equipment_type || 'All',
        issue_pattern: rule.issue_pattern,
        recommended_part: rule.recommended_part,
        reason: rule.reason,
        confidence: rule.confidence,
        frequency: result.cnt,
        affected_issues: result.affected,
      });
    }
  }

  // Sort by frequency descending
  recommendations.sort((a, b) => b.frequency - a.frequency);
  return recommendations;
}
