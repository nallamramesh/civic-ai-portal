import { db } from './config';

export interface PolicyStep {
  level: number;
  designationId: string;
  designationName: string;
  scope: 'ward' | 'village' | 'mandal' | 'district' | 'state';
  deadlineDays: number;
  notifyOnAssign?: boolean;
}

export interface ResolvedPolicy {
  id: string;
  name: string;
  steps: PolicyStep[];
}

export interface JurisdictionInput {
  districtId: string;
  mandalId: string;
  villageId: string;
  wardId: string;
}

export interface MatchedOfficer {
  uid: string;
  fullName: string;
  designationName: string;
  designationId: string;
}

/**
 * Finds the best active escalation policy for a given category and district.
 * Priority:
 *  1) Category + District exact match
 *  2) Category match (all districts)
 *  3) Global default (categoryId == null / '')
 */
export async function resolveEscalationPolicy(
  categoryId: string,
  districtId: string
): Promise<ResolvedPolicy | null> {
  const snap = await db.collection('escalationPolicies').where('active', '==', true).get();
  if (snap.empty) return null;

  let exactMatch: ResolvedPolicy | null = null;
  let categoryMatch: ResolvedPolicy | null = null;
  let globalDefault: ResolvedPolicy | null = null;

  snap.forEach((doc) => {
    const d = doc.data();
    const steps = Array.isArray(d.steps) ? (d.steps as PolicyStep[]).sort((a, b) => a.level - b.level) : [];
    if (steps.length === 0) return;

    const candidate: ResolvedPolicy = {
      id: doc.id,
      name: String(d.name || 'Configured Policy'),
      steps,
    };

    const pCat = d.categoryId || null;
    const pDist = d.districtId || null;

    if (pCat === categoryId && pDist === districtId) {
      exactMatch = candidate;
    } else if (pCat === categoryId && !pDist) {
      categoryMatch = candidate;
    } else if (!pCat && (!pDist || pDist === districtId)) {
      globalDefault = candidate;
    }
  });

  return exactMatch || categoryMatch || globalDefault;
}

/**
 * Finds the active officer matching a designation and geographical jurisdiction.
 * Uses strict scope matching with clean fallback inside the same jurisdiction hierarchy.
 */
export async function findResponsibleOfficer(
  step: PolicyStep,
  location: JurisdictionInput
): Promise<MatchedOfficer | null> {
  const candidatesSnap = await db
    .collection('users')
    .where('role', '==', 'employee')
    .where('accountStatus', '==', 'active')
    .where('designationId', '==', step.designationId)
    .get();

  if (candidatesSnap.empty) {
    return null;
  }

  const candidates = candidatesSnap.docs.map((doc) => ({
    uid: doc.id,
    fullName: String(doc.data().fullName || 'Assigned Officer'),
    designationName: String(doc.data().designationName || step.designationName),
    designationId: String(doc.data().designationId || step.designationId),
    districtId: String(doc.data().districtId || ''),
    mandalId: String(doc.data().mandalId || ''),
    villageId: String(doc.data().villageId || ''),
    wardId: String(doc.data().wardId || ''),
  }));

  const matchByScope = () => {
    switch (step.scope) {
      case 'ward':
        return (
          candidates.find((c) => c.wardId === location.wardId) ||
          candidates.find((c) => c.villageId === location.villageId) ||
          candidates.find((c) => c.mandalId === location.mandalId) ||
          candidates.find((c) => c.districtId === location.districtId)
        );
      case 'village':
        return (
          candidates.find((c) => c.villageId === location.villageId) ||
          candidates.find((c) => c.mandalId === location.mandalId) ||
          candidates.find((c) => c.districtId === location.districtId)
        );
      case 'mandal':
        return (
          candidates.find((c) => c.mandalId === location.mandalId) ||
          candidates.find((c) => c.districtId === location.districtId)
        );
      case 'district':
        return candidates.find((c) => c.districtId === location.districtId);
      case 'state':
        return candidates[0];
      default:
        return candidates.find((c) => c.districtId === location.districtId);
    }
  };

  const matched = matchByScope();
  if (!matched) return null;

  return {
    uid: matched.uid,
    fullName: matched.fullName,
    designationName: matched.designationName,
    designationId: matched.designationId,
  };
}
