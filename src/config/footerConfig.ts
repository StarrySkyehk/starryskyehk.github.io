import type { FooterConfig } from "../types/config";

// 页脚配置
export const footerConfig: FooterConfig = {
	enable: true, // 是否启用Footer HTML注入功能
	customHtml:
		'<a href="/status.html" class="transition link text-[var(--primary)] font-medium">站点状态与连通性自检</a>', // HTML格式的自定义页脚信息
};
