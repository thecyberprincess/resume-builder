import type { ResumeData } from './types';

/**
 * 初始示例数据 —— 全部为虚构演示内容，不对应任何真实个人。
 *
 * 你可以直接把它替换成自己的素材，或者在界面里逐条编辑。
 * 建议只在这里放「占位/示例」内容；真实简历数据保存在浏览器 localStorage，
 * 通过右上角「数据 → 导出备份」自行备份，不需要写回源码。
 */
export const defaultResumeData: ResumeData = {
  personal: {
    fullName: '林一舟',
    title: 'AI 产品运营',
    email: 'demo@example.com',
    phone: '138-0000-0000',
    location: '上海 · 随时到岗',
    website: '',
    summary: '',
    avatarUrl: '',
  },

  // 核心优势：一行一个卖点，按岗位勾选。设置为 false 的只会留在素材库
  highlights: [
    {
      id: 'h1',
      include: true,
      text: '3 年 C 端产品运营经验，擅长把用户反馈拆成可执行的迭代项，主导过 2 个从 0 到 1 的增长项目。',
    },
    {
      id: 'h2',
      include: false,
      text: '数据驱动：熟练使用 SQL / Python 做归因分析，习惯用复盘结论推进下一轮方案。',
    },
    {
      id: 'h3',
      include: false,
      text: '跨团队协作：长期与研发、设计、市场三方对齐节奏，能独立推进多线程项目落地。',
    },
  ],

  workExperience: [
    {
      id: 'w1',
      include: true,
      company: '星野互动（示例）',
      position: 'AI 产品运营',
      startDate: '2024-03',
      endDate: '至今',
      current: true,
      description:
        '• 负责 AI 助手产品的日常运营，围绕新用户激活搭建「引导—试用—转化」路径，把注册转化率从 8% 提升到 15%。\n• 建立用户反馈分级机制，按 P0/P1 跟进问题并推动研发修复，P0 问题平均响应时间缩短到 4 小时以内。\n• 每月输出运营复盘，把活动数据、留存与付费表现拆成可复用结论，沉淀成团队共用的执行清单。',
    },
    {
      id: 'w2',
      include: true,
      company: '青柠数据（示例）',
      position: '内容运营实习生',
      startDate: '2023-07',
      endDate: '2023-12',
      current: false,
      description:
        '• 独立负责公众号与小红书的选题、撰写与排期，3 个月产出 40+ 篇内容，单篇最高阅读 5 万+。\n• 用表格搭建内容数据看板，跟踪打开率、完读率与转化路径，据此调整选题方向，平均打开率提升 30%。\n• 参与 2 场线上活动的策划与执行，负责物料、话术与用户答疑，活动累计参与 2000+ 人。',
    },
    {
      id: 'w3',
      include: false,
      company: '远山文化（示例）',
      position: '活动策划',
      startDate: '2022-09',
      endDate: '2023-06',
      current: false,
      description:
        '• 统筹校园品牌活动的从策划到落地，独立完成主题设计、动线与预算方案，单场到场 300+ 人。\n• 协调 10 人现场执行团队，按「人、货、场」拆分分工，保障各环节按节点推进。',
    },
  ],

  projects: [
    {
      id: 'p1',
      include: true,
      name: '本地简历工坊 · 从 0 到 1',
      link: '',
      description:
        '• 独立设计并开发一套本地运行的简历工具（React + TypeScript / Node.js），完成需求梳理、交互设计、前后端实现与多轮迭代。\n• 接入大模型完成翻译、润色、诊断三类能力，并把结果做成「预览—确认—采用」的流程，避免 AI 直接覆盖用户原文。',
      techStack: 'React / TypeScript / Node.js / Tailwind CSS',
    },
    {
      id: 'p2',
      include: true,
      name: '新用户激活增长实验',
      link: '',
      description:
        '• 针对注册后 7 日内流失问题设计 3 组引导方案，用 A/B 测试验证，选出最优路径后全量上线。\n• 次周留存提升 12 个百分点，方案沉淀为后续版本的标准引导流程。',
      techStack: '数据分析 / A/B 测试 / 用户研究',
    },
    {
      id: 'p3',
      include: false,
      name: '校园品牌合作活动（示例）',
      link: '',
      description:
        '• 对接品牌方与校内社团，独立完成活动企划、预算与现场总控，活动曝光 10 万+。',
      techStack: '活动策划 / 商务对接',
    },
  ],

  education: [
    {
      id: 'e1',
      include: true,
      school: '江南理工大学（示例）',
      degree: '信息管理与信息系统 · 本科',
      startDate: '2019-09',
      endDate: '2023-06',
      description: 'GPA 3.6/4.0，校级创新创业大赛二等奖。',
    },
  ],

  skills: [
    { id: 's1', include: true, name: 'SQL · Python · 数据分析', level: 4 },
    { id: 's2', include: true, name: 'AI 产品设计 · Prompt 设计 · RAG', level: 4 },
    { id: 's3', include: true, name: '增长实验 · A/B 测试 · 用户研究', level: 4 },
    { id: 's4', include: false, name: '内容策划 · 文案撰写', level: 4 },
    { id: 's5', include: false, name: '英语 CET-6', level: 3 },
  ],
};

export default defaultResumeData;
