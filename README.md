# 浮纹 FLOTTA · V16

Windows 安装 Node.js 22.12+ 或 24 LTS 后完整解压，双击「启动网站.cmd」。首次启动联网下载依赖，自动打开 http://127.0.0.1:5173/ 。保留终端，Ctrl+C 停止。若端口被占用，关闭之前的预览进程后重试。

## 构建与发布

在本目录依次运行 npm ci、npm run build、npm run preview。访问 http://127.0.0.1:4173/ 检查生产版。静态托管时上传 dist 里的全部文件并保持目录结构。Vercel 导入仓库时使用 Vite、npm run build 和 dist，根目录为本目录。

index.html 包含布局和样式。public/src 下的经典脚本共享作用域，按页面顺序加载。Vite 可提示这些脚本不参与模块打包，构建时原样复制。setup.cjs 从锁定的 three 依赖复制运行库及许可。浏览器需启用 WebGL。不同端口的浏览器本地存储相互独立。

## GitHub
安装 Git 和 GitHub CLI，登录 gh auth login 后可双击 push-github.cmd 将本版本上传至当前账号的新私有仓库 flotta-web。若同名仓库已存在则创建失败，不会覆盖。
