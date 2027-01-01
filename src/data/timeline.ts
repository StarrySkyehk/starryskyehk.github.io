import type { TimelineItem } from "../components/features/timeline/types";

export const timelineData: TimelineItem[] = [
	{
		id: "personal-site-launch",
		title: "个人站点与自定义域名上线",
		description:
			"完成 starryskye.xn--0iv.gay 绑定与强制 HTTPS 配置，切换至 Mizuki (Astro) 主题，通过 GitHub Actions 自动构建部署。",
		type: "project",
		startDate: "2027-01-01",
		location: "Hong Kong",
		skills: ["Astro", "TypeScript", "Tailwind CSS", "GitHub Pages"],
		achievements: [
			"绑定自定义域名 starryskye.xn--0iv.gay 并开启 Enforce HTTPS",
			"整合项目、技能、时间轴与连通性自检入口",
		],
		links: [
			{
				name: "访问站点",
				url: "https://starryskye.xn--0iv.gay/",
				type: "website",
			},
			{
				name: "GitHub 仓库",
				url: "https://github.com/StarrySkyehk/starryskyehk.github.io",
				type: "project",
			},
		],
		icon: "material-symbols:rocket-launch",
		color: "#EC4899",
		featured: true,
	},
	{
		id: "cross-platform-2026-12",
		title: "跨平台移植与本地效率工具拓展",
		description:
			"发布百万行 CSV 查看器 csvscope-ios，推进 Kumone Windows 桌面移植版与 LX Music Mobile iOS 自动构建移植。",
		type: "project",
		startDate: "2026-12-19",
		endDate: "2026-12-30",
		skills: ["Tauri 2", "Rust", "React", "TypeScript", "SwiftUI"],
		achievements: [
			"csvscope-ios 实现本地百万行虚拟化流畅浏览",
			"lx-music-mobile-ios 支持 GitHub Actions 自动构建未签名 IPA",
		],
		icon: "material-symbols:code",
		color: "#6366F1",
		featured: true,
	},
	{
		id: "ios-tools-2026-12",
		title: "集中打造 iOS 原生系统级工具矩阵",
		description:
			"围绕音视频硬件压缩、Metal 像素级看图、内存压力遥测、SSD 测速、相册清理及链接解析下载器发布多个开源项目。",
		type: "project",
		startDate: "2026-12-04",
		endDate: "2026-12-12",
		skills: ["Swift", "SwiftUI", "Metal", "VideoToolbox", "Python"],
		achievements: [
			"CompressionStudio 实现零第三方依赖本地硬件级压缩",
			"RasterScope 基于 Metal 实现最高 128× 零插值像素放大",
			"link-downloader-iOS 收获社区 Star 与持续反馈",
		],
		icon: "material-symbols:phone-iphone",
		color: "#0EA5E9",
		featured: true,
	},
	{
		id: "shader-media-2026-10",
		title: "着色器与媒体体验增强探索",
		description:
			"围绕 GLSL 着色器、动画播放画质增强与投屏工具展开折腾与持续迭代。",
		type: "project",
		startDate: "2026-10-25",
		endDate: "2026-11-08",
		skills: ["GLSL", "Shader", "Swift"],
		achievements: [
			"推进 kazumi-airplay 与 Windows_Anime4K 项目",
		],
		icon: "material-symbols:auto-awesome",
		color: "#8B5CF6",
	},
	{
		id: "github-actions-start",
		title: "开启 GitHub Actions 自动化构建",
		description:
			"从 aseprite-builder 开始使用 GitHub Actions 完成多平台自动化编译与打包。",
		type: "achievement",
		startDate: "2025-09-30",
		skills: ["GitHub Actions", "Git", "CI/CD"],
		achievements: [
			"建立起自动化构建与发布工作流",
		],
		icon: "material-symbols:build",
		color: "#10B981",
	},
];

const visibleTimeline = () => timelineData.filter((item) => !item.hidden);

export const getTimelineStats = () => {
	const list = visibleTimeline();
	const total = list.length;
	const byType = {
		education: list.filter((item) => item.type === "education").length,
		work: list.filter((item) => item.type === "work").length,
		project: list.filter((item) => item.type === "project").length,
		achievement: list.filter((item) => item.type === "achievement").length,
	};
	return { total, byType };
};

export const getTimelineByType = (type?: string) => {
	const list = visibleTimeline();
	if (!type || type === "all") {
		return list.sort(
			(a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
		);
	}
	return list
		.filter((item) => item.type === type)
		.sort(
			(a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
		);
};

export const getFeaturedTimeline = () =>
	visibleTimeline()
		.filter((item) => item.featured)
		.sort(
			(a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
		);

export const getCurrentItems = () =>
	visibleTimeline().filter((item) => !item.endDate);

export const getTotalWorkExperience = () => {
	const workItems = visibleTimeline().filter((item) => item.type === "work");
	let totalMonths = 0;
	workItems.forEach((item) => {
		const startDate = new Date(item.startDate);
		const endDate = item.endDate ? new Date(item.endDate) : new Date();
		const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
		const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
		totalMonths += diffMonths;
	});
	return {
		years: Math.floor(totalMonths / 12),
		months: totalMonths % 12,
	};
};
