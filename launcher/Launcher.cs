using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace LotLauncher
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
            if (!File.Exists(Path.Combine(root, "desktop", "main.js")) ||
                !File.Exists(Path.Combine(root, "web", "dist", "index.html")))
            {
                MessageBox.Show("请把启动器放在 auction-rjgc-client 项目根目录后再运行。",
                    "落槌启动器", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            Application.Run(new Splash(root));
        }
    }

    internal sealed class Splash : Form
    {
        private readonly string root;
        private readonly string logs;
        private readonly Label status;
        private readonly Label hint;
        private readonly Font titleFont;
        private readonly Font statusFont;
        private readonly Font smallFont;
        private bool working;

        public Splash(string root)
        {
            this.root = root;
            logs = Path.Combine(root, ".local", "logs");
            Text = "落槌 · 启动器";
            ClientSize = new Size(470, 252);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(11, 10, 8);
            ShowInTaskbar = true;
            TopMost = true;
            DoubleBuffered = true;

            string iconPath = Path.Combine(root, "desktop", "assets", "icon.ico");
            if (File.Exists(iconPath))
            {
                try { Icon = new Icon(iconPath); } catch { }
            }

            titleFont = new Font("Microsoft YaHei UI", 24f, FontStyle.Bold);
            statusFont = new Font("Microsoft YaHei UI", 10.5f, FontStyle.Regular);
            smallFont = new Font("Microsoft YaHei UI", 9f, FontStyle.Regular);

            Label title = new Label();
            title.Text = "落 槌";
            title.ForeColor = Color.FromArgb(200, 164, 100);
            title.Font = titleFont;
            title.AutoSize = true;
            title.Location = new Point(36, 34);
            Controls.Add(title);

            Label latin = new Label();
            latin.Text = "PROPERTY AUCTION";
            latin.ForeColor = Color.FromArgb(141, 134, 120);
            latin.Font = smallFont;
            latin.AutoSize = true;
            latin.Location = new Point(40, 84);
            Controls.Add(latin);

            Panel line = new Panel();
            line.BackColor = Color.FromArgb(200, 164, 100);
            line.Location = new Point(40, 112);
            line.Size = new Size(48, 2);
            Controls.Add(line);

            status = new Label();
            status.Text = "正在准备本地服务…";
            status.ForeColor = Color.FromArgb(242, 236, 225);
            status.Font = statusFont;
            status.AutoSize = false;
            status.Location = new Point(40, 138);
            status.Size = new Size(390, 28);
            Controls.Add(status);

            hint = new Label();
            hint.Text = "首次启动需要初始化数据库，约 10–20 秒";
            hint.ForeColor = Color.FromArgb(141, 134, 120);
            hint.Font = smallFont;
            hint.AutoSize = false;
            hint.Location = new Point(40, 172);
            hint.Size = new Size(390, 22);
            Controls.Add(hint);

            Label close = new Label();
            close.Text = "×";
            close.ForeColor = Color.FromArgb(141, 134, 120);
            close.Font = new Font("Microsoft YaHei UI", 14f, FontStyle.Regular);
            close.TextAlign = ContentAlignment.MiddleCenter;
            close.Location = new Point(430, 10);
            close.Size = new Size(28, 28);
            close.Cursor = Cursors.Hand;
            close.Click += delegate { Close(); };
            Controls.Add(close);

            KeyPreview = true;
            KeyDown += delegate(object sender, KeyEventArgs e)
            {
                if (e.KeyCode == Keys.Escape) Close();
            };
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            using (Pen pen = new Pen(Color.FromArgb(58, 50, 36)))
            {
                e.Graphics.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
            }
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            if (working) return;
            working = true;
            RunStartup();
        }

        private void SetStatus(string text)
        {
            status.Text = text;
            status.Refresh();
            Application.DoEvents();
        }

        private void RunStartup()
        {
            try
            {
                Directory.CreateDirectory(logs);
                if (!PortOpen(3306))
                {
                    StartMysql();
                }
                RunMigrations();
                if (!PortOpen(8051))
                {
                    StartBackend();
                }
                SetStatus("正在打开落槌…");
                StartElectron();
                Thread.Sleep(700);
                SetStatus("已启动");
                hint.Text = "窗口已打开，本启动器将自动关闭";
                hint.Refresh();
                Application.DoEvents();
                Thread.Sleep(700);
                Close();
            }
            catch (Exception ex)
            {
                SetStatus("启动失败");
                hint.Text = "日志目录：" + logs;
                hint.ForeColor = Color.FromArgb(216, 72, 42);
                hint.Refresh();
                MessageBox.Show(this, ex.Message + "\n\n日志目录：\n" + logs,
                    "落槌启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void StartMysql()
        {
            SetStatus("正在启动 MySQL…");
            string baseDir = Path.Combine(root, "release-runtime", "mysql");
            string dataDir = Path.Combine(root, ".local", "mysql-data");
            string mysqld = Path.Combine(baseDir, "bin", "mysqld.exe");
            if (!File.Exists(mysqld))
            {
                throw new Exception("找不到内置 MySQL：\n" + mysqld +
                    "\n\n请确认 release-runtime\\mysql 没有被删除。");
            }
            bool fresh = !Directory.Exists(Path.Combine(dataDir, "mysql"));
            Directory.CreateDirectory(dataDir);
            if (fresh)
            {
                SetStatus("正在初始化数据库…");
                string initLog = Path.Combine(logs, "mysql-init.log");
                RunWait("cmd.exe",
                    "/c \"\"" + mysqld + "\" --initialize-insecure --basedir=\"" + baseDir +
                    "\" --datadir=\"" + dataDir + "\" > \"" + initLog + "\" 2>&1\"",
                    root, 180, "MySQL 初始化失败，请查看 " + initLog);
            }
            ProcessStartInfo info = new ProcessStartInfo(mysqld);
            info.Arguments = "--basedir=\"" + baseDir + "\" --datadir=\"" + dataDir + "\" --port=3306";
            info.WorkingDirectory = root;
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            Process.Start(info);
            if (!WaitPort(3306, 45, "正在启动 MySQL"))
            {
                throw new Exception("MySQL 未能在 45 秒内启动。\n请查看 .local\\mysql-data 下的错误日志。");
            }
            if (fresh)
            {
                SeedDatabase();
            }
        }

        private string DbDir()
        {
            string runtimeDb = Path.Combine(root, "release-runtime", "db");
            if (Directory.Exists(runtimeDb)) return runtimeDb;
            string sibling = Path.Combine(root, "..", "auction-rjgc", "db");
            if (Directory.Exists(sibling)) return sibling;
            return Path.Combine(root, "db");
        }

        private string DemoDataFile()
        {
            string runtimeDemo = Path.Combine(root, "release-runtime", "db", "demo-data.sql");
            if (File.Exists(runtimeDemo)) return runtimeDemo;
            return Path.Combine(root, "db", "demo-data.sql");
        }

        private void SeedDatabase()
        {
            SetStatus("正在写入演示数据…");
            string db = DbDir();
            foreach (string name in new string[] { "schema.sql", "demo-user.sql" })
            {
                string file = Path.Combine(db, name);
                if (!File.Exists(file)) throw new Exception("找不到数据库脚本：" + file);
                RunSql(file);
            }
            string demoData = DemoDataFile();
            if (!File.Exists(demoData)) throw new Exception("找不到演示数据脚本：" + demoData);
            RunSql(demoData);
            File.WriteAllText(Path.Combine(root, ".local", "mysql-data", ".seeded"),
                DateTime.Now.ToString("o"));
        }

        private void RunMigrations()
        {
            string db = DbDir();
            if (!Directory.Exists(db)) return;
            string[] migrations = Directory.GetFiles(db, "migrate-*.sql");
            Array.Sort(migrations, StringComparer.Ordinal);
            foreach (string file in migrations)
            {
                RunSql(file);
            }
        }

        private void RunSql(string file)
        {
            string mysql = Path.Combine(root, "release-runtime", "mysql", "bin", "mysql.exe");
            string log = Path.Combine(logs, "mysql-seed.log");
            RunWait("cmd.exe",
                "/c \"\"" + mysql + "\" --port=3306 -u root --skip-password --default-character-set=utf8mb4 < \"" +
                file + "\" >> \"" + log + "\" 2>&1\"",
                root, 120, "导入 " + Path.GetFileName(file) + " 失败，请查看 " + log);
        }

        private void StartBackend()
        {
            SetStatus("正在启动后端…");
            string java = Path.Combine(root, "release-runtime", "jre", "bin", "java.exe");
            string jar = Path.Combine(root, "release-runtime", "backend.jar");
            if (!File.Exists(java) || !File.Exists(jar))
            {
                throw new Exception("找不到内置后端：\n" + jar +
                    "\n\n请确认 release-runtime\\backend.jar 与 jre 没有被删除。");
            }
            string log = Path.Combine(logs, "backend.log");
            string cacheEnabled = String.Equals(
                Environment.GetEnvironmentVariable("AUCTION_SEARCH_CACHE_ENABLED"),
                "true", StringComparison.OrdinalIgnoreCase) ? "true" : "false";
            RunDetached("cmd.exe",
                "/c \"\"" + java + "\" -jar \"" + jar + "\" --server.port=8051 --server.address=127.0.0.1" +
                " --spring.datasource.url=jdbc:mysql://127.0.0.1:3306/property_auction" +
                " --spring.datasource.username=root --spring.datasource.password=" +
                " --auction.search-cache.enabled=" + cacheEnabled + " > \"" + log + "\" 2>&1\"",
                root);
            if (!WaitPort(8051, 150, "正在启动后端"))
            {
                throw new Exception("后端未能在 150 秒内启动。\n请查看 " + log);
            }
        }

        [System.Runtime.InteropServices.DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        private void StartElectron()
        {
            Process[] running = Process.GetProcessesByName("electron");
            foreach (Process process in running)
            {
                if (process.MainWindowHandle != IntPtr.Zero)
                {
                    SetForegroundWindow(process.MainWindowHandle);
                    SetStatus("落槌已在运行");
                    Thread.Sleep(500);
                    Close();
                    return;
                }
            }
            string electron = Path.Combine(root, "desktop", "node_modules", "electron", "dist", "electron.exe");
            if (!File.Exists(electron))
            {
                throw new Exception("找不到 Electron：\n" + electron +
                    "\n\n请先在 desktop 目录执行 npm install。");
            }
            ProcessStartInfo info = new ProcessStartInfo(electron, ".");
            info.WorkingDirectory = Path.Combine(root, "desktop");
            info.UseShellExecute = true;
            Process.Start(info);
        }

        private bool WaitPort(int port, int seconds, string label)
        {
            Stopwatch watch = Stopwatch.StartNew();
            int last = -1;
            while (watch.Elapsed.TotalSeconds < seconds)
            {
                if (PortOpen(port)) return true;
                int left = seconds - (int)watch.Elapsed.TotalSeconds;
                if (left != last)
                {
                    last = left;
                    SetStatus(label + "… " + left + "s");
                }
                Thread.Sleep(350);
                Application.DoEvents();
            }
            return PortOpen(port);
        }

        private static bool PortOpen(int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult result = client.BeginConnect("127.0.0.1", port, null, null);
                    if (!result.AsyncWaitHandle.WaitOne(350)) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        private static void RunWait(string file, string arguments, string workdir, int timeoutSeconds, string errorMessage)
        {
            ProcessStartInfo info = new ProcessStartInfo(file, arguments);
            info.WorkingDirectory = workdir;
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            using (Process process = Process.Start(info))
            {
                if (!process.WaitForExit(timeoutSeconds * 1000))
                {
                    try { process.Kill(); } catch { }
                    throw new Exception(errorMessage + "（超时）");
                }
                if (process.ExitCode != 0)
                {
                    throw new Exception(errorMessage + "（退出码 " + process.ExitCode + "）");
                }
            }
        }

        private static void RunDetached(string file, string arguments, string workdir)
        {
            ProcessStartInfo info = new ProcessStartInfo(file, arguments);
            info.WorkingDirectory = workdir;
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            Process.Start(info);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                if (titleFont != null) titleFont.Dispose();
                if (statusFont != null) statusFont.Dispose();
                if (smallFont != null) smallFont.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}
