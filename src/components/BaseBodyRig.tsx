import React, { useRef, useState } from 'react';
import { resolveAssetUrl } from '../data/spriteCatalog';

export interface RigPose {
  leftUpperArm: number;
  leftLowerArm: number;
  rightUpperArm: number;
  rightLowerArm: number;
  leftThigh: number;
  leftShin: number;
  rightThigh: number;
  rightShin: number;
}

export type RigJointId = keyof RigPose;

export const DEFAULT_RIG_POSE: RigPose = {
  leftUpperArm: 3,
  leftLowerArm: -1,
  rightUpperArm: -3,
  rightLowerArm: 1,
  leftThigh: 1,
  leftShin: -1,
  rightThigh: -1,
  rightShin: 1,
};

export const RIG_POSE_PRESETS: { id: string; label: string; pose: RigPose }[] = [
  {
    id: 'standard',
    label: 'มาตรฐาน',
    pose: DEFAULT_RIG_POSE,
  },
  {
    id: 'fitted',
    label: 'พอดีตัว',
    pose: {
      leftUpperArm: 0,
      leftLowerArm: 0,
      rightUpperArm: 0,
      rightLowerArm: 0,
      leftThigh: 0,
      leftShin: 0,
      rightThigh: 0,
      rightShin: 0,
    },
  },
  {
    id: 'oversized',
    label: 'โอเวอร์ไซส์',
    pose: {
      leftUpperArm: 14,
      leftLowerArm: -6,
      rightUpperArm: -14,
      rightLowerArm: 6,
      leftThigh: 5,
      leftShin: -3,
      rightThigh: -5,
      rightShin: 3,
    },
  },
];

export const RIG_JOINT_LIMITS: Record<RigJointId, [number, number]> = {
  leftUpperArm: [-18, 68],
  leftLowerArm: [-75, 65],
  rightUpperArm: [-68, 18],
  rightLowerArm: [-65, 75],
  leftThigh: [-12, 34],
  leftShin: [-38, 28],
  rightThigh: [-34, 12],
  rightShin: [-28, 38],
};

const MIRROR_MAP: Record<RigJointId, RigJointId> = {
  leftUpperArm: 'rightUpperArm',
  rightUpperArm: 'leftUpperArm',
  leftLowerArm: 'rightLowerArm',
  rightLowerArm: 'leftLowerArm',
  leftThigh: 'rightThigh',
  rightThigh: 'leftThigh',
  leftShin: 'rightShin',
  rightShin: 'leftShin',
};

const JOINT_LABELS: Record<RigJointId, string> = {
  leftUpperArm: 'ต้นแขนซ้าย',
  leftLowerArm: 'ปลายแขนซ้าย',
  rightUpperArm: 'ต้นแขนขวา',
  rightLowerArm: 'ปลายแขนขวา',
  leftThigh: 'ต้นขาซ้าย',
  leftShin: 'หน้าแข้งซ้าย',
  rightThigh: 'ต้นขาขวา',
  rightShin: 'หน้าแข้งขวา',
};

export type BodyRigId = 'rig-1' | 'rig-2';

interface StaticPartGeom {
  url: string;
  w: number;
  h: number;
  x: number;
  y: number;
}

interface JointPartGeom {
  url: string;
  w: number;
  h: number;
  ox: number;
  oy: number;
}

export interface RigGeometry {
  zOrderVariant: BodyRigId;
  head: StaticPartGeom;
  neck: StaticPartGeom;
  upperTorso: StaticPartGeom;
  lowerTorso: StaticPartGeom;
  shoulderL: Point2D;
  shoulderR: Point2D;
  elbowFromShoulderL: { dx: number; dy: number };
  elbowFromShoulderR: { dx: number; dy: number };
  wristFromElbowL: { dx: number; dy: number };
  wristFromElbowR: { dx: number; dy: number };
  upperArmL: JointPartGeom;
  upperArmR: JointPartGeom;
  lowerArmL: JointPartGeom;
  lowerArmR: JointPartGeom;
  handL: JointPartGeom;
  handR: JointPartGeom;
  hipL: Point2D;
  hipR: Point2D;
  kneeFromHipL: { dx: number; dy: number };
  kneeFromHipR: { dx: number; dy: number };
  ankleFromKneeL: { dx: number; dy: number };
  ankleFromKneeR: { dx: number; dy: number };
  thighL: JointPartGeom;
  thighR: JointPartGeom;
  shinL: JointPartGeom;
  shinR: JointPartGeom;
  footL: JointPartGeom;
  footR: JointPartGeom;
}

// Rig 1: Balanced 8-head fashion-figure geometry in 380x680 SVG coordinates (cx = 190)
export const RIG_GEOM: RigGeometry = {
  zOrderVariant: 'rig-1',
  head: { url: '/sprites/basebody_rig/head.png', w: 76, h: 89, x: 190 - 38, y: 24 },
  neck: { url: '/sprites/basebody_rig/neck.png', w: 44, h: 44, x: 190 - 22, y: 92 },
  upperTorso: {
    url: '/sprites/basebody_rig/upper_torso.png',
    w: 152,
    h: 158,
    x: 190 - 76,
    y: 110,
  },
  lowerTorso: {
    url: '/sprites/basebody_rig/lower_torso.png',
    w: 116,
    h: 140,
    x: 190 - 58,
    y: 218,
  },

  // Arm joint pivots and bone vectors
  shoulderL: { x: 134, y: 147 },
  shoulderR: { x: 246, y: 147 },
  elbowFromShoulderL: { dx: -7, dy: 76 },
  elbowFromShoulderR: { dx: 7, dy: 76 },
  wristFromElbowL: { dx: -5, dy: 92 },
  wristFromElbowR: { dx: 5, dy: 92 },

  upperArmL: { url: '/sprites/basebody_rig/upper_arm_l.png', w: 50, h: 110, ox: -28, oy: -18 },
  upperArmR: { url: '/sprites/basebody_rig/upper_arm_r.png', w: 50, h: 110, ox: -22, oy: -18 },
  lowerArmL: { url: '/sprites/basebody_rig/lower_arm_l.png', w: 42, h: 120, ox: -21, oy: -19 },
  lowerArmR: { url: '/sprites/basebody_rig/lower_arm_r.png', w: 42, h: 120, ox: -21, oy: -19 },
  handL: { url: '/sprites/basebody_rig/hand_l.png', w: 44, h: 66, ox: -23, oy: -14 },
  handR: { url: '/sprites/basebody_rig/hand_r.png', w: 44, h: 66, ox: -21, oy: -14 },

  // Leg joint pivots and bone vectors
  hipL: { x: 165, y: 324 },
  hipR: { x: 215, y: 324 },
  kneeFromHipL: { dx: 1, dy: 135 },
  kneeFromHipR: { dx: -1, dy: 135 },
  ankleFromKneeL: { dx: -1, dy: 137 },
  ankleFromKneeR: { dx: 1, dy: 137 },

  thighL: { url: '/sprites/basebody_rig/thigh_l.png', w: 64, h: 180, ox: -33, oy: -22 },
  thighR: { url: '/sprites/basebody_rig/thigh_r.png', w: 64, h: 180, ox: -31, oy: -22 },
  shinL: { url: '/sprites/basebody_rig/shin_l.png', w: 50, h: 182, ox: -25, oy: -34 },
  shinR: { url: '/sprites/basebody_rig/shin_r.png', w: 50, h: 182, ox: -25, oy: -34 },
  footL: { url: '/sprites/basebody_rig/foot_l.png', w: 56, h: 70, ox: -34, oy: -18 },
  footR: { url: '/sprites/basebody_rig/foot_r.png', w: 56, h: 70, ox: -22, oy: -18 },
};

// Rig 2: Exact geometry mapped from /sprites/basebody_2_rig/rig.json (scale = 0.425, cx = 190, top = 24)
export const RIG_GEOM_2: RigGeometry = {
  zOrderVariant: 'rig-2',
  head: { url: '/sprites/basebody_2_rig/head.png', w: 69.28, h: 86.7, x: 155.58, y: 24 },
  neck: { url: '/sprites/basebody_2_rig/neck.png', w: 67.58, h: 55.68, x: 156.43, y: 92.43 },
  upperTorso: {
    url: '/sprites/basebody_2_rig/upper_torso.png',
    w: 155.98,
    h: 176.38,
    x: 112.23,
    y: 114.1,
  },
  lowerTorso: {
    url: '/sprites/basebody_2_rig/lower_torso.png',
    w: 106.68,
    h: 100.73,
    x: 136.88,
    y: 252.65,
  },

  // Arm joint pivots and bone vectors
  shoulderL: { x: 133.48, y: 160.85 },
  shoulderR: { x: 246.53, y: 160.85 },
  elbowFromShoulderL: { dx: -14.45, dy: 85.0 },
  elbowFromShoulderR: { dx: 14.45, dy: 85.0 },
  wristFromElbowL: { dx: -8.5, dy: 74.38 },
  wristFromElbowR: { dx: 8.5, dy: 74.38 },

  upperArmL: { url: '/sprites/basebody_2_rig/upper_arm_l.png', w: 57.8, h: 128.35, ox: -34.43, oy: -22.95 },
  upperArmR: { url: '/sprites/basebody_2_rig/upper_arm_r.png', w: 57.8, h: 128.35, ox: -22.95, oy: -22.95 },
  lowerArmL: { url: '/sprites/basebody_2_rig/lower_arm_l.png', w: 42.93, h: 107.95, ox: -22.95, oy: -19.55 },
  lowerArmR: { url: '/sprites/basebody_2_rig/lower_arm_r.png', w: 42.93, h: 107.95, ox: -19.55, oy: -19.55 },
  handL: { url: '/sprites/basebody_2_rig/hand_l.png', w: 36.55, h: 81.6, ox: -16.15, oy: -13.6 },
  handR: { url: '/sprites/basebody_2_rig/hand_r.png', w: 35.28, h: 81.6, ox: -19.98, oy: -13.6 },

  // Leg joint pivots and bone vectors
  hipL: { x: 162.38, y: 330.85 },
  hipR: { x: 217.63, y: 330.85 },
  kneeFromHipL: { dx: -4.25, dy: 131.75 },
  kneeFromHipR: { dx: 4.25, dy: 131.75 },
  ankleFromKneeL: { dx: -1.06, dy: 121.13 },
  ankleFromKneeR: { dx: 1.06, dy: 121.13 },

  thighL: { url: '/sprites/basebody_2_rig/thigh_l.png', w: 65.88, h: 185.73, ox: -33.58, oy: -30.6 },
  thighR: { url: '/sprites/basebody_2_rig/thigh_r.png', w: 65.88, h: 185.73, ox: -31.88, oy: -30.6 },
  shinL: { url: '/sprites/basebody_2_rig/shin_l.png', w: 50.15, h: 159.38, ox: -26.35, oy: -22.95 },
  shinR: { url: '/sprites/basebody_2_rig/shin_r.png', w: 49.73, h: 159.38, ox: -22.95, oy: -22.95 },
  footL: { url: '/sprites/basebody_2_rig/foot_l.png', w: 53.13, h: 77.35, ox: -34.64, oy: -14.88 },
  footR: { url: '/sprites/basebody_2_rig/foot_r.png', w: 53.13, h: 77.35, ox: -18.06, oy: -14.88 },
};

export const RIG_GEOMETRIES: Record<BodyRigId, RigGeometry> = {
  'rig-1': RIG_GEOM,
  'rig-2': RIG_GEOM_2,
};

export interface Point2D {
  x: number;
  y: number;
}

export interface ComputedRigJoints {
  shoulderL: Point2D;
  elbowL: Point2D;
  wristL: Point2D;
  shoulderR: Point2D;
  elbowR: Point2D;
  wristR: Point2D;
  hipL: Point2D;
  kneeL: Point2D;
  ankleL: Point2D;
  hipR: Point2D;
  kneeR: Point2D;
  ankleR: Point2D;
  leftWristAngle: number;
  rightWristAngle: number;
}

function rotateVec(dx: number, dy: number, deg: number): Point2D {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}

export function computeRigJoints(
  pose: RigPose,
  rigId: BodyRigId = 'rig-1',
): ComputedRigJoints {
  const geom = RIG_GEOMETRIES[rigId];
  const eL = rotateVec(
    geom.elbowFromShoulderL.dx,
    geom.elbowFromShoulderL.dy,
    pose.leftUpperArm,
  );
  const elbowL = { x: geom.shoulderL.x + eL.x, y: geom.shoulderL.y + eL.y };
  const wL = rotateVec(
    geom.wristFromElbowL.dx,
    geom.wristFromElbowL.dy,
    pose.leftUpperArm + pose.leftLowerArm,
  );
  const wristL = { x: elbowL.x + wL.x, y: elbowL.y + wL.y };

  const eR = rotateVec(
    geom.elbowFromShoulderR.dx,
    geom.elbowFromShoulderR.dy,
    pose.rightUpperArm,
  );
  const elbowR = { x: geom.shoulderR.x + eR.x, y: geom.shoulderR.y + eR.y };
  const wR = rotateVec(
    geom.wristFromElbowR.dx,
    geom.wristFromElbowR.dy,
    pose.rightUpperArm + pose.rightLowerArm,
  );
  const wristR = { x: elbowR.x + wR.x, y: elbowR.y + wR.y };

  const kL = rotateVec(
    geom.kneeFromHipL.dx,
    geom.kneeFromHipL.dy,
    pose.leftThigh,
  );
  const kneeL = { x: geom.hipL.x + kL.x, y: geom.hipL.y + kL.y };
  const aL = rotateVec(
    geom.ankleFromKneeL.dx,
    geom.ankleFromKneeL.dy,
    pose.leftThigh + pose.leftShin,
  );
  const ankleL = { x: kneeL.x + aL.x, y: kneeL.y + aL.y };

  const kR = rotateVec(
    geom.kneeFromHipR.dx,
    geom.kneeFromHipR.dy,
    pose.rightThigh,
  );
  const kneeR = { x: geom.hipR.x + kR.x, y: geom.hipR.y + kR.y };
  const aR = rotateVec(
    geom.ankleFromKneeR.dx,
    geom.ankleFromKneeR.dy,
    pose.rightThigh + pose.rightShin,
  );
  const ankleR = { x: kneeR.x + aR.x, y: kneeR.y + aR.y };

  return {
    shoulderL: geom.shoulderL,
    elbowL,
    wristL,
    shoulderR: geom.shoulderR,
    elbowR,
    wristR,
    hipL: geom.hipL,
    kneeL,
    ankleL,
    hipR: geom.hipR,
    kneeR,
    ankleR,
    leftWristAngle: pose.leftUpperArm + pose.leftLowerArm,
    rightWristAngle: pose.rightUpperArm + pose.rightLowerArm,
  };
}

interface BaseBodyRigProps {
  pose: RigPose;
  rigId?: BodyRigId;
  filterId: string;
}

/**
 * Renders the 16-part articulated basebody rig (/sprites/basebody_rig/ or /sprites/basebody_2_rig/)
 * using Forward Kinematics nested transforms with each rig's exact joint z-order.
 */
export const BaseBodyRig: React.FC<BaseBodyRigProps> = ({
  pose,
  rigId = 'rig-1',
  filterId,
}) => {
  const geom = RIG_GEOMETRIES[rigId];
  const joints = computeRigJoints(pose, rigId);
  const lLegTotal = pose.leftThigh + pose.leftShin;
  const rLegTotal = pose.rightThigh + pose.rightShin;
  const lArmTotal = pose.leftUpperArm + pose.leftLowerArm;
  const rArmTotal = pose.rightUpperArm + pose.rightLowerArm;

  const renderJointPart = (
    part: JointPartGeom,
    pivot: Point2D,
    angle: number,
  ) => (
    <g transform={`translate(${pivot.x}, ${pivot.y}) rotate(${angle})`}>
      <image
        href={resolveAssetUrl(part.url)}
        x={part.ox}
        y={part.oy}
        width={part.w}
        height={part.h}
        preserveAspectRatio="none"
      />
    </g>
  );

  const renderStaticPart = (part: StaticPartGeom) => (
    <image
      href={resolveAssetUrl(part.url)}
      x={part.x}
      y={part.y}
      width={part.w}
      height={part.h}
      preserveAspectRatio="none"
    />
  );

  if (geom.zOrderVariant === 'rig-2') {
    // Rig 2 exact zOrder from /sprites/basebody_2_rig/rig.json
    return (
      <g aria-hidden="true" filter={`url(#${filterId})`}>
        {renderJointPart(geom.footL, joints.ankleL, lLegTotal)}
        {renderJointPart(geom.footR, joints.ankleR, rLegTotal)}
        {renderJointPart(geom.shinL, joints.kneeL, lLegTotal)}
        {renderJointPart(geom.shinR, joints.kneeR, rLegTotal)}
        {renderJointPart(geom.thighL, joints.hipL, pose.leftThigh)}
        {renderJointPart(geom.thighR, joints.hipR, pose.rightThigh)}
        {renderStaticPart(geom.lowerTorso)}
        {renderStaticPart(geom.neck)}
        {renderStaticPart(geom.upperTorso)}
        {renderJointPart(geom.upperArmL, joints.shoulderL, pose.leftUpperArm)}
        {renderJointPart(geom.upperArmR, joints.shoulderR, pose.rightUpperArm)}
        {renderJointPart(geom.lowerArmL, joints.elbowL, lArmTotal)}
        {renderJointPart(geom.lowerArmR, joints.elbowR, rArmTotal)}
        {renderStaticPart(geom.head)}
        {renderJointPart(geom.handL, joints.wristL, lArmTotal)}
        {renderJointPart(geom.handR, joints.wristR, rArmTotal)}
      </g>
    );
  }

  return (
    <g aria-hidden="true" filter={`url(#${filterId})`}>
      {/* 1. Feet */}
      {renderJointPart(geom.footL, joints.ankleL, lLegTotal)}
      {renderJointPart(geom.footR, joints.ankleR, rLegTotal)}

      {/* 2. Shins */}
      {renderJointPart(geom.shinL, joints.kneeL, lLegTotal)}
      {renderJointPart(geom.shinR, joints.kneeR, rLegTotal)}

      {/* 3. Thighs */}
      {renderJointPart(geom.thighL, joints.hipL, pose.leftThigh)}
      {renderJointPart(geom.thighR, joints.hipR, pose.rightThigh)}

      {/* 4. Lower Torso / Pelvis */}
      {renderStaticPart(geom.lowerTorso)}

      {/* 5. Upper Torso */}
      {renderStaticPart(geom.upperTorso)}

      {/* 6. Neck */}
      {renderStaticPart(geom.neck)}

      {/* 7. Lower Arms & Hands */}
      {renderJointPart(geom.lowerArmL, joints.elbowL, lArmTotal)}
      {renderJointPart(geom.lowerArmR, joints.elbowR, rArmTotal)}
      {renderJointPart(geom.handL, joints.wristL, lArmTotal)}
      {renderJointPart(geom.handR, joints.wristR, rArmTotal)}

      {/* 8. Upper Arms */}
      {renderJointPart(geom.upperArmL, joints.shoulderL, pose.leftUpperArm)}
      {renderJointPart(geom.upperArmR, joints.shoulderR, pose.rightUpperArm)}

      {/* 9. Head */}
      {renderStaticPart(geom.head)}
    </g>
  );
};

interface RigPoseOverlayProps {
  pose: RigPose;
  rigId?: BodyRigId;
  mirrorSymmetry: boolean;
  onChangePose: (next: RigPose) => void;
  onActiveJointChange?: (label: string | null, angle: number | null) => void;
}

function normalizeDeg(deg: number): number {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): Point2D | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const transformed = pt.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

interface HandleSpec {
  id: RigJointId;
  handle: Point2D;
  pivot: Point2D;
  restVec: { dx: number; dy: number };
  parentAngle: number;
}

/**
 * Interactive SVG rig skeleton overlay rendered on top of garments when Pose Mode is active.
 * Lets users drag elbows, wrists, knees, and ankles directly to align arms/legs with sleeves & pants.
 */
export const RigPoseOverlay: React.FC<RigPoseOverlayProps> = ({
  pose,
  rigId = 'rig-1',
  mirrorSymmetry,
  onChangePose,
  onActiveJointChange,
}) => {
  const [draggingId, setDraggingId] = useState<RigJointId | null>(null);
  const [hoveredId, setHoveredId] = useState<RigJointId | null>(null);
  const activeSvgRef = useRef<SVGSVGElement | null>(null);

  const geom = RIG_GEOMETRIES[rigId];
  const joints = computeRigJoints(pose, rigId);

  const handles: HandleSpec[] = [
    {
      id: 'leftUpperArm',
      handle: joints.elbowL,
      pivot: joints.shoulderL,
      restVec: geom.elbowFromShoulderL,
      parentAngle: 0,
    },
    {
      id: 'leftLowerArm',
      handle: joints.wristL,
      pivot: joints.elbowL,
      restVec: geom.wristFromElbowL,
      parentAngle: pose.leftUpperArm,
    },
    {
      id: 'rightUpperArm',
      handle: joints.elbowR,
      pivot: joints.shoulderR,
      restVec: geom.elbowFromShoulderR,
      parentAngle: 0,
    },
    {
      id: 'rightLowerArm',
      handle: joints.wristR,
      pivot: joints.elbowR,
      restVec: geom.wristFromElbowR,
      parentAngle: pose.rightUpperArm,
    },
    {
      id: 'leftThigh',
      handle: joints.kneeL,
      pivot: joints.hipL,
      restVec: geom.kneeFromHipL,
      parentAngle: 0,
    },
    {
      id: 'leftShin',
      handle: joints.ankleL,
      pivot: joints.kneeL,
      restVec: geom.ankleFromKneeL,
      parentAngle: pose.leftThigh,
    },
    {
      id: 'rightThigh',
      handle: joints.kneeR,
      pivot: joints.hipR,
      restVec: geom.kneeFromHipR,
      parentAngle: 0,
    },
    {
      id: 'rightShin',
      handle: joints.ankleR,
      pivot: joints.kneeR,
      restVec: geom.ankleFromKneeR,
      parentAngle: pose.rightThigh,
    },
  ];

  const updateAngleFromPointer = (
    spec: HandleSpec,
    svg: SVGSVGElement,
    clientX: number,
    clientY: number,
  ) => {
    const pt = clientToSvgPoint(svg, clientX, clientY);
    if (!pt) return;

    const dx = pt.x - spec.pivot.x;
    const dy = pt.y - spec.pivot.y;
    if (Math.hypot(dx, dy) < 6) return;

    const restAngleDeg = (Math.atan2(spec.restVec.dy, spec.restVec.dx) * 180) / Math.PI;
    const pointerAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const rawLocal = normalizeDeg(pointerAngleDeg - restAngleDeg - spec.parentAngle);
    const [minA, maxA] = RIG_JOINT_LIMITS[spec.id];
    const clamped = Math.round(clamp(rawLocal, minA, maxA));

    const next: RigPose = { ...pose, [spec.id]: clamped };
    if (mirrorSymmetry) {
      const mirrorId = MIRROR_MAP[spec.id];
      const [mMin, mMax] = RIG_JOINT_LIMITS[mirrorId];
      next[mirrorId] = Math.round(clamp(-clamped, mMin, mMax));
    }

    onChangePose(next);
    onActiveJointChange?.(JOINT_LABELS[spec.id], clamped);
  };

  const boneLines: [Point2D, Point2D][] = [
    [joints.shoulderL, joints.elbowL],
    [joints.elbowL, joints.wristL],
    [joints.shoulderR, joints.elbowR],
    [joints.elbowR, joints.wristR],
    [joints.hipL, joints.kneeL],
    [joints.kneeL, joints.ankleL],
    [joints.hipR, joints.kneeR],
    [joints.kneeR, joints.ankleR],
  ];

  const rootPivots: Point2D[] = [
    joints.shoulderL,
    joints.shoulderR,
    joints.hipL,
    joints.hipR,
  ];

  return (
    <g data-rig-overlay="true">
      {/* Technical bone guide lines */}
      {boneLines.map(([a, b], idx) => (
        <line
          key={idx}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="#B8332A"
          strokeOpacity={0.55}
          strokeWidth={1.6}
          strokeDasharray="4 3"
          pointerEvents="none"
        />
      ))}

      {/* Fixed root pivot anchors (shoulders & hips) */}
      {rootPivots.map((p, idx) => (
        <circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r={3.5}
          fill="#FAF9F5"
          stroke="#161615"
          strokeWidth={1.4}
          pointerEvents="none"
        />
      ))}

      {/* Draggable joint handles (elbows, wrists, knees, ankles) */}
      {handles.map((spec) => {
        const isDragging = draggingId === spec.id;
        const isHovered = hoveredId === spec.id;
        const active = isDragging || isHovered;
        const radius = isDragging ? 8.5 : isHovered ? 7.5 : 6.5;

        return (
          <g
            key={spec.id}
            style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
            onPointerEnter={() => {
              setHoveredId(spec.id);
              if (!draggingId) {
                onActiveJointChange?.(JOINT_LABELS[spec.id], pose[spec.id]);
              }
            }}
            onPointerLeave={() => {
              setHoveredId(null);
              if (!draggingId) {
                onActiveJointChange?.(null, null);
              }
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const svg = e.currentTarget.ownerSVGElement;
              if (!svg) return;
              activeSvgRef.current = svg;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraggingId(spec.id);
              updateAngleFromPointer(spec, svg, e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingId !== spec.id || !activeSvgRef.current) return;
              e.stopPropagation();
              updateAngleFromPointer(spec, activeSvgRef.current, e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (draggingId !== spec.id) return;
              e.stopPropagation();
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              setDraggingId(null);
              onActiveJointChange?.(null, null);
            }}
            onPointerCancel={() => {
              setDraggingId(null);
              onActiveJointChange?.(null, null);
            }}
          >
            {/* Generous invisible hit area for effortless drag */}
            <circle cx={spec.handle.x} cy={spec.handle.y} r={16} fill="transparent" />
            {/* Subtle outer halo when active */}
            {active && (
              <circle
                cx={spec.handle.x}
                cy={spec.handle.y}
                r={radius + 4}
                fill="#B8332A"
                fillOpacity={0.18}
                pointerEvents="none"
              />
            )}
            {/* Crisp Japanese-editorial handle disc */}
            <circle
              cx={spec.handle.x}
              cy={spec.handle.y}
              r={radius}
              fill={isDragging ? '#B8332A' : '#FFFFFF'}
              stroke={active ? '#B8332A' : '#161615'}
              strokeWidth={1.8}
              pointerEvents="none"
            />
            <circle
              cx={spec.handle.x}
              cy={spec.handle.y}
              r={2}
              fill={isDragging ? '#FFFFFF' : '#B8332A'}
              pointerEvents="none"
            />
          </g>
        );
      })}
    </g>
  );
};
