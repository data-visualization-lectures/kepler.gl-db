// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

type OverwriteSource = {projectId?: unknown; canOverwrite?: unknown} | null | undefined;

/**
 * 上書き保存してよいプロジェクトの id を返す。
 * canOverwrite が true で projectId が空でない文字列のときだけその id（前後の空白を除いた値）を返し、
 * それ以外は null を返す。expectedProjectId が渡された場合は、id が一致するときだけ返す。
 */
export function getOverwritableProjectId(
  source: OverwriteSource,
  expectedProjectId?: string
): string | null {
  if (!source || source.canOverwrite !== true) {
    return null;
  }
  const rawId = source.projectId;
  if (typeof rawId !== 'string') {
    return null;
  }
  const projectId = rawId.trim();
  if (!projectId) {
    return null;
  }
  if (expectedProjectId !== undefined && projectId !== expectedProjectId) {
    return null;
  }
  return projectId;
}
