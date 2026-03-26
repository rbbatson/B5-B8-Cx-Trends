/**
 * recommendations.js — Spare parts recommendation engine
 *
 * Rules-based: examines frequency of (equipmentType, issueType) combinations
 * and generates transparent, explainable recommendations.
 */

const Recommendations = (() => {

  // ── Recommendation Rules ──
  // Each rule: { match, threshold, sparePart, reason }
  // match can filter by equipmentType and/or issueType (null = any)
  const RULES = [
    {
      equipmentType: null,
      issueType: 'Labeling',
      threshold: 3,
      sparePart: 'Spare label stock, engraved nameplates, label printer supplies',
      reason: 'Recurring labeling issues indicate a need for on-hand labeling materials to address deficiencies promptly.',
    },
    {
      equipmentType: 'Breaker',
      issueType: null,
      threshold: 3,
      sparePart: 'Spare breaker accessory kits (handles, aux contacts, shunt trips, alarm contacts)',
      reason: 'Repeated breaker issues suggest keeping accessory kits on-site for quick replacement.',
    },
    {
      equipmentType: null,
      issueType: 'Controls Issue',
      threshold: 3,
      sparePart: 'Spare sensors, relays, controllers, I/O modules',
      reason: 'Controls issues recur across equipment; stocking common control components reduces downtime.',
    },
    {
      equipmentType: 'Valve / Actuator',
      issueType: null,
      threshold: 2,
      sparePart: 'Spare actuators, positioners, valve packing kits',
      reason: 'Valve and actuator issues can cause system downtime; having spares on-site speeds repairs.',
    },
    {
      equipmentType: 'Cooling Equipment',
      issueType: null,
      threshold: 3,
      sparePart: 'Fan belts, air filters, refrigerant, contactors, fan motors',
      reason: 'Cooling equipment is critical to data center operations; common service parts should be stocked.',
    },
    {
      equipmentType: 'UPS',
      issueType: null,
      threshold: 2,
      sparePart: 'Spare batteries, DC capacitors, cooling fans',
      reason: 'UPS failures can cause immediate power loss; critical spare parts should be available on-site.',
    },
    {
      equipmentType: null,
      issueType: 'Sensor / Device',
      threshold: 3,
      sparePart: 'Spare sensors, transducers, gauges, transmitters',
      reason: 'Frequent sensor/device issues warrant keeping replacement instruments on hand.',
    },
    {
      equipmentType: null,
      issueType: 'Torque / Connection',
      threshold: 5,
      sparePart: 'Calibrated torque tools, compression lugs, wire connectors, anti-oxidant compound',
      reason: 'High volume of connection issues indicates need for proper torque tools and termination hardware.',
    },
    {
      equipmentType: null,
      issueType: 'Leak / Flow / Pressure',
      threshold: 3,
      sparePart: 'Gaskets, pipe seals, pipe fittings, thread sealant, hose clamps',
      reason: 'Recurring leak/pressure issues suggest stocking common pipe and fitting repair materials.',
    },
    {
      equipmentType: 'Generator',
      issueType: null,
      threshold: 2,
      sparePart: 'Fuel filters, oil filters, air filters, belts, coolant, starter batteries',
      reason: 'Generators require regular consumable replacement; keep maintenance parts on-site.',
    },
    {
      equipmentType: 'ATS',
      issueType: null,
      threshold: 3,
      sparePart: 'Spare ATS controller boards, contact kits, auxiliary contacts',
      reason: 'ATS reliability is critical for redundancy; spare parts enable rapid repair.',
    },
    {
      equipmentType: 'Chiller',
      issueType: null,
      threshold: 2,
      sparePart: 'Refrigerant, compressor oil, condenser fan motors, filter driers',
      reason: 'Chiller issues can impact entire cooling plant; stock critical maintenance parts.',
    },
    {
      equipmentType: 'Pump',
      issueType: null,
      threshold: 2,
      sparePart: 'Mechanical seals, impellers, bearings, coupling inserts',
      reason: 'Pump failures cause flow interruptions; having rebuild kits available reduces downtime.',
    },
    {
      equipmentType: null,
      issueType: 'Missing Component',
      threshold: 5,
      sparePart: 'Common hardware (fasteners, covers, brackets), miscellaneous electrical components',
      reason: 'High count of missing components suggests procurement gaps; stock common replacement items.',
    },
    {
      equipmentType: 'Transformer',
      issueType: null,
      threshold: 2,
      sparePart: 'Cooling fans, tap changer contacts, bushing kits, desiccant breathers',
      reason: 'Transformer issues can cause extended outages; critical components should be stocked.',
    },
  ];

  function generate(issues) {
    const recommendations = [];

    // Count (equipmentType, issueType) combinations
    const comboCounts = {};
    const equipCounts = {};
    const issueCounts = {};

    issues.forEach(i => {
      const eq = i.equipmentType || 'Unknown';
      const it = i.issueType || 'Unknown';
      const comboKey = `${eq}|||${it}`;
      comboCounts[comboKey] = (comboCounts[comboKey] || 0) + 1;
      equipCounts[eq] = (equipCounts[eq] || 0) + 1;
      issueCounts[it] = (issueCounts[it] || 0) + 1;
    });

    RULES.forEach(rule => {
      if (rule.equipmentType && rule.issueType) {
        // Match specific combo
        const key = `${rule.equipmentType}|||${rule.issueType}`;
        const count = comboCounts[key] || 0;
        if (count >= rule.threshold) {
          recommendations.push({
            equipmentType: rule.equipmentType,
            issuePattern: rule.issueType,
            sparePart: rule.sparePart,
            reason: rule.reason,
            count,
          });
        }
      } else if (rule.equipmentType) {
        // Match equipment type regardless of issue type
        const count = equipCounts[rule.equipmentType] || 0;
        if (count >= rule.threshold) {
          // Find the most common issue type for this equipment
          const topIssue = findTopIssueForEquipment(issues, rule.equipmentType);
          recommendations.push({
            equipmentType: rule.equipmentType,
            issuePattern: `Various (top: ${topIssue})`,
            sparePart: rule.sparePart,
            reason: rule.reason,
            count,
          });
        }
      } else if (rule.issueType) {
        // Match issue type regardless of equipment type
        const count = issueCounts[rule.issueType] || 0;
        if (count >= rule.threshold) {
          const topEquip = findTopEquipmentForIssue(issues, rule.issueType);
          recommendations.push({
            equipmentType: `Various (top: ${topEquip})`,
            issuePattern: rule.issueType,
            sparePart: rule.sparePart,
            reason: rule.reason,
            count,
          });
        }
      }
    });

    // Sort by count descending
    recommendations.sort((a, b) => b.count - a.count);
    return recommendations;
  }

  function findTopIssueForEquipment(issues, equipType) {
    const counts = {};
    issues.filter(i => i.equipmentType === equipType).forEach(i => {
      const it = i.issueType || 'Unknown';
      counts[it] = (counts[it] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  }

  function findTopEquipmentForIssue(issues, issueType) {
    const counts = {};
    issues.filter(i => i.issueType === issueType).forEach(i => {
      const eq = i.equipmentType || 'Unknown';
      counts[eq] = (counts[eq] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  }

  function render(issues) {
    const container = document.getElementById('recommendations-container');
    const recs = generate(issues);

    if (recs.length === 0) {
      container.innerHTML = '<div class="no-recommendations">No spare parts recommendations at this time. Add more issue data or lower thresholds to generate recommendations.</div>';
      return;
    }

    let html = `<table class="recommendations-table">
      <thead><tr>
        <th>Equipment Type</th>
        <th>Issue Pattern</th>
        <th>Suggested Spare Part</th>
        <th>Reason</th>
        <th>Count</th>
      </tr></thead><tbody>`;

    recs.forEach(r => {
      html += `<tr>
        <td>${escHtml(r.equipmentType)}</td>
        <td>${escHtml(r.issuePattern)}</td>
        <td>${escHtml(r.sparePart)}</td>
        <td>${escHtml(r.reason)}</td>
        <td style="text-align:center;font-weight:700;">${r.count}</td>
      </tr>`;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { render, generate };
})();
