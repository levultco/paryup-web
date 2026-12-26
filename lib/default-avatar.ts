const USER_ACCENTS = [
  "#C8452F",
  "#1F7A66",
  "#9E6A13",
  "#2F5597",
  "#9A3A33",
  "#7B6F59",
  "#2A7E9E",
  "#6E7E2C",
  "#B45A30",
  "#4A505C",
  "#567D70",
  "#A2642D",
  "#17706E",
  "#7C772C",
  "#567791",
  "#7A4E37",
  "#936450",
  "#457042",
  "#B5482F",
  "#27455F",
  "#5E7584",
  "#A33A38",
  "#40578A",
  "#886D42",
];

export function defaultAvatarIndex(userId: string) {
  let hash = 0x811c9dc5;
  for (const char of `user:${userId}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  }
  hash ^= hash >>> 15;
  return (hash >>> 0) % USER_ACCENTS.length;
}

export function defaultAvatarUrl(userId: string) {
  return `/avatars/user-${String(defaultAvatarIndex(userId) + 1).padStart(2, "0")}.webp`;
}

export function defaultAvatarAccent(userId: string) {
  return USER_ACCENTS[defaultAvatarIndex(userId)];
}
