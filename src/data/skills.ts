// 技能展示数据配置

export interface Skill {
	id: string;
	name: string;
	description: string;
	icon: string; // Iconify 图标名
	category: "frontend" | "backend" | "database" | "tools" | "other";
	level: "beginner" | "intermediate" | "advanced" | "expert";
	experience: {
		years: number;
		months: number;
	};
	projects?: string[];
	certifications?: string[];
	color?: string;
	hidden?: boolean;
}

export const skillsData: Skill[] = [
	{
		id: "swift",
		name: "Swift / SwiftUI",
		description: "构建纯本地优先的原生 iOS / iPadOS 应用，注重顺滑交互与低依赖。",
		icon: "logos:swift",
		category: "frontend",
		level: "advanced",
		experience: { years: 2, months: 0 },
		projects: ["compression-ios", "raster-scope", "csvscope-ios", "ramforge"],
		color: "#F05138",
	},
	{
		id: "metal-glsl",
		name: "Metal / GLSL 着色器",
		description: "像素级零插值渲染、实时分屏对比与动画画质增强着色器。",
		icon: "mdi:shader",
		category: "other",
		level: "intermediate",
		experience: { years: 1, months: 2 },
		projects: ["raster-scope", "kazumi-airplay"],
		color: "#7C3AED",
	},
	{
		id: "javascript",
		name: "JavaScript",
		description: "用于工具插件、Web 控制台、静态站点交互与脚本自动化。",
		icon: "logos:javascript",
		category: "frontend",
		level: "advanced",
		experience: { years: 2, months: 6 },
		projects: ["antigravity-bili-scroll", "dsh-purge-community"],
		color: "#F7DF1E",
	},
	{
		id: "typescript",
		name: "TypeScript",
		description: "类型安全的前端与跨平台移植开发，提升长期维护效率。",
		icon: "logos:typescript-icon",
		category: "frontend",
		level: "intermediate",
		experience: { years: 1, months: 6 },
		projects: ["lx-music-mobile-ios", "starryskyehk-site"],
		color: "#3178C6",
	},
	{
		id: "react-tauri",
		name: "Tauri 2 / Rust / React",
		description: "轻量化跨平台桌面应用移植与高性能原生后端能力。",
		icon: "logos:rust",
		category: "backend",
		level: "intermediate",
		experience: { years: 1, months: 0 },
		projects: ["kumone-windows"],
		color: "#DEA584",
	},
	{
		id: "python",
		name: "Python",
		description: "用于链接解析、数据处理脚本及日常自动化小工具。",
		icon: "logos:python",
		category: "backend",
		level: "intermediate",
		experience: { years: 2, months: 0 },
		projects: ["link-downloader-ios"],
		color: "#3776AB",
	},
	{
		id: "github-actions",
		name: "GitHub Actions",
		description: "自动构建未签名 IPA、多平台打包与静态站 CI/CD 部署流水线。",
		icon: "mdi:github",
		category: "tools",
		level: "advanced",
		experience: { years: 1, months: 8 },
		projects: ["lx-music-mobile-ios", "starryskyehk-site"],
		color: "#24292F",
	},
	{
		id: "git",
		name: "Git",
		description: "日常版本管理、开源项目维护与多平台移植同步。",
		icon: "logos:git-icon",
		category: "tools",
		level: "advanced",
		experience: { years: 2, months: 6 },
		color: "#F05032",
	},
];

const visibleSkills = () => skillsData.filter((s) => !s.hidden);

export const getSkillStats = () => {
	const list = visibleSkills();
	const total = list.length;
	const byLevel = {
		beginner: list.filter((s) => s.level === "beginner").length,
		intermediate: list.filter((s) => s.level === "intermediate").length,
		advanced: list.filter((s) => s.level === "advanced").length,
		expert: list.filter((s) => s.level === "expert").length,
	};
	const byCategory = {
		frontend: list.filter((s) => s.category === "frontend").length,
		backend: list.filter((s) => s.category === "backend").length,
		database: list.filter((s) => s.category === "database").length,
		tools: list.filter((s) => s.category === "tools").length,
		other: list.filter((s) => s.category === "other").length,
	};
	return { total, byLevel, byCategory };
};

export const getSkillsByCategory = (category?: string) => {
	const list = visibleSkills();
	if (!category || category === "all") return list;
	return list.filter((s) => s.category === category);
};

export const getAdvancedSkills = () =>
	visibleSkills().filter((s) => s.level === "advanced" || s.level === "expert");

export const getTotalExperience = () => {
	const totalMonths = visibleSkills().reduce(
		(total, skill) => total + skill.experience.years * 12 + skill.experience.months,
		0,
	);
	return {
		years: Math.floor(totalMonths / 12),
		months: totalMonths % 12,
	};
};
