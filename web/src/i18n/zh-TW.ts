// 畫面文字集中在這裡；App 名稱改名只要改 appName（和 vite.config.ts 的 PWA manifest）
export const t = {
  appName: '寶貝吃什麼',
  tagline: '寶寶副食品的食譜、備餐與用餐記錄',
} as const

export const reactionLabel = { love: '愛吃', ok: '普通', refuse: '不吃' } as const
/** 反應的代表色：愛吃綠、普通黃、不吃紅（列表標籤與選擇按鈕共用） */
export const reactionColor = { love: '#5a9e6f', ok: '#d9a441', refuse: '#c96f4a' } as const
export const amountLabel = { all: '吃光', most: '大半', half: '一半', few: '幾口' } as const
export const mealLabel = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '點心' } as const
export const roleLabel = { owner: '建立者', member: '成員' } as const
