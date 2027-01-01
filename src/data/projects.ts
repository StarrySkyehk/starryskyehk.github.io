// 项目展示数据（取自 StarrySkyehk 的真实 GitHub 公开仓库）

export interface Project {
	id: string;
	title: string;
	description: string;
	image: string;
	category: "web" | "mobile" | "desktop" | "other";
	techStack: string[];
	status: "completed" | "in-progress" | "planned";
	liveDemo?: string;
	sourceCode?: string;
	visitUrl?: string;
	startDate: string;
	endDate?: string;
	featured?: boolean;
	tags?: string[];
	showImage?: boolean;
	hidden?: boolean;
}

export const projectsData: Project[] = [
	{
		id: "compression-ios",
		title: "压影工坊 CompressionStudio",
		description:
			"零第三方依赖的纯本地 iOS 硬件级图片与视频压缩工具，基于 SwiftUI、VideoToolbox 与 ImageIO，支持 HEVC 10-bit、目标体积压缩、EXIF/GPS 隐私擦除与分屏对比。",
		image: "",
		category: "mobile",
		techStack: ["Swift", "SwiftUI", "VideoToolbox", "ImageIO"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/compression_ios",
		startDate: "2026-12-04",
		featured: true,
		tags: ["iOS", "原创", "本地优先"],
		showImage: false,
	},
	{
		id: "raster-scope",
		title: "RasterScope",
		description:
			"专为 iOS 打造的零插值（Nearest-Neighbor）像素级看图工具：基于 Metal 着色器实现最高 128× 物理像素放大、分屏插值对比、像素网格、取色器与无损整数倍 PNG 导出。",
		image: "",
		category: "mobile",
		techStack: ["Swift", "Metal", "Shader"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/RasterScope",
		startDate: "2026-12-04",
		featured: true,
		tags: ["iOS", "Metal", "像素工具"],
		showImage: false,
	},
	{
		id: "link-downloader-ios",
		title: "link-downloader-iOS",
		description:
			"原生 iOS SwiftUI 链接解析下载器，支持多平台视频与网盘链接解析下载。",
		image: "",
		category: "mobile",
		techStack: ["SwiftUI", "Python", "iOS"],
		status: "in-progress",
		sourceCode: "https://github.com/StarrySkyehk/link-downloader-iOS",
		startDate: "2026-12-08",
		featured: true,
		tags: ["iOS", "移植", "下载器"],
		showImage: false,
	},
	{
		id: "ramforge",
		title: "RAMForge",
		description:
			"iOS / iPadOS 原生内存压力测试与系统遥测工具，支持 Mach phys_footprint、Jetsam OOM 探测、Metal GPU 负载、120Hz FPS 监控与报告导出。",
		image: "",
		category: "mobile",
		techStack: ["SwiftUI", "Mach", "Metal"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/RAMForge",
		startDate: "2026-12-07",
		featured: true,
		tags: ["iOS", "性能诊断", "原创"],
		showImage: false,
	},
	{
		id: "csvscope-ios",
		title: "csvscope-ios",
		description:
			"本地优先的高性能 iOS 百万行 CSV 查看器，支持搜索、筛选与虚拟化流畅渲染。",
		image: "",
		category: "mobile",
		techStack: ["Swift", "SwiftUI"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/csvscope-ios",
		startDate: "2026-12-23",
		featured: false,
		tags: ["iOS", "CSV", "本地优先"],
		showImage: false,
	},
	{
		id: "flashgauge",
		title: "FlashGauge",
		description:
			"iOS 专业存储与外接 SSD 测速诊断工具，支持 F_NOCACHE、4K IOPS、SLC 缓存与 TLC/QLC 介质特征分析。",
		image: "",
		category: "mobile",
		techStack: ["SwiftUI", "Storage"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/FlashGauge",
		startDate: "2026-12-07",
		featured: false,
		tags: ["iOS", "测速", "原创"],
		showImage: false,
	},
	{
		id: "bytesort-ios",
		title: "ByteSort_ios",
		description:
			"按文件大小排序并批量清理 iOS 相册空间的纯本地应用。",
		image: "",
		category: "mobile",
		techStack: ["Swift", "Photos"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/ByteSort_ios",
		startDate: "2026-12-05",
		featured: false,
		tags: ["iOS", "相册清理", "本地优先"],
		showImage: false,
	},
	{
		id: "kumone-windows",
		title: "Kumone Windows 版",
		description:
			"Kumone（雲の音）的非官方 Windows 桌面移植版，基于 Tauri 2（Rust + React）构建。",
		image: "",
		category: "desktop",
		techStack: ["Tauri 2", "Rust", "React"],
		status: "in-progress",
		sourceCode: "https://github.com/StarrySkyehk/kumone_Windows",
		startDate: "2026-12-19",
		featured: true,
		tags: ["Windows", "移植", "Tauri"],
		showImage: false,
	},
	{
		id: "lx-music-mobile-ios",
		title: "lx-music-mobile-ios",
		description:
			"基于 lx-music-mobile 的非官方 iOS 移植版，支持 GitHub Actions 自动构建未签名 IPA。",
		image: "",
		category: "mobile",
		techStack: ["TypeScript", "GitHub Actions", "iOS"],
		status: "in-progress",
		sourceCode: "https://github.com/StarrySkyehk/lx-music-mobile-ios",
		startDate: "2026-12-19",
		featured: false,
		tags: ["iOS", "移植", "CI/CD"],
		showImage: false,
	},
	{
		id: "antigravity-bili-scroll",
		title: "antigravity-bili-scroll",
		description:
			"Google Antigravity 刷 B 站插件：自动浏览动态、生成日报、私信/评论监听与 Sidecar Web 可视化控制台。",
		image: "",
		category: "other",
		techStack: ["JavaScript", "MCP", "Web UI"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/antigravity-bili-scroll",
		startDate: "2026-12-05",
		featured: false,
		tags: ["插件", "MCP", "自动化"],
		showImage: false,
	},
	{
		id: "kazumi-airplay",
		title: "kazumi-airplay",
		description:
			"围绕动画播放体验与 GLSL 着色器画质增强展开的开源工具项目。",
		image: "",
		category: "other",
		techStack: ["GLSL", "Shader"],
		status: "in-progress",
		sourceCode: "https://github.com/StarrySkyehk/kazumi-airplay",
		startDate: "2026-10-25",
		featured: false,
		tags: ["GLSL", "媒体", "原创"],
		showImage: false,
	},
	{
		id: "dsh-purge-community",
		title: "dsh-purge Community",
		description:
			"DeepSeek Harness 社区维护版：宿主兼容、状态诊断、提示词管理、更新与本机备份回滚。",
		image: "",
		category: "other",
		techStack: ["JavaScript", "CLI"],
		status: "in-progress",
		sourceCode: "https://github.com/StarrySkyehk/dsh-purge_Anigravity",
		startDate: "2026-12-19",
		featured: false,
		tags: ["工具", "维护"],
		showImage: false,
	},
	{
		id: "starryskyehk-site",
		title: "StarrySkyehk 个人网站",
		description:
			"基于 Mizuki (Astro) 驱动的个人博客与作品集网站，绑定自定义域名 starryskye.xn--0iv.gay 并由 GitHub Actions 自动部署。",
		image: "",
		category: "web",
		techStack: ["Astro", "TypeScript", "Tailwind CSS", "Svelte"],
		status: "completed",
		sourceCode: "https://github.com/StarrySkyehk/starryskyehk.github.io",
		visitUrl: "https://starryskye.xn--0iv.gay/",
		startDate: "2027-01-01",
		featured: true,
		tags: ["博客", "Mizuki", "GitHub Pages"],
		showImage: false,
	},
];

const visibleProjects = () => projectsData.filter((p) => !p.hidden);

export const getProjectStats = () => {
	const list = visibleProjects();
	const total = list.length;
	const completed = list.filter((p) => p.status === "completed").length;
	const inProgress = list.filter((p) => p.status === "in-progress").length;
	const planned = list.filter((p) => p.status === "planned").length;
	return { total, completed, inProgress, planned };
};

export const getProjectsByCategory = (category?: string) => {
	const list = visibleProjects();
	if (!category || category === "all") return list;
	return list.filter((p) => p.category === category);
};

export const getFeaturedProjects = () =>
	visibleProjects().filter((p) => p.featured);

export const getAllTechStack = () => {
	const techSet = new Set<string>();
	visibleProjects().forEach((project) => {
		project.techStack.forEach((tech) => techSet.add(tech));
	});
	return Array.from(techSet).sort();
};
