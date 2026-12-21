#include "pty.h"
#include <util.h>
#include <unistd.h>
#include <sys/ioctl.h>
#include <signal.h>

int tv_spawn(const char *cwd, char *const argv[], char *const envp[], unsigned short cols, unsigned short rows, pid_t *pid_out) {
    struct winsize ws = { rows, cols, 0, 0 };
    int master = -1;
    pid_t pid = forkpty(&master, NULL, NULL, &ws);
    if (pid < 0) return -1;
    if (pid == 0) {
        signal(SIGPIPE, SIG_DFL);
        if (cwd) chdir(cwd);
        execve(argv[0], argv, envp);
        _exit(127);
    }
    *pid_out = pid;
    return master;
}

int tv_resize(int fd, unsigned short cols, unsigned short rows) {
    struct winsize ws = { rows, cols, 0, 0 };
    return ioctl(fd, TIOCSWINSZ, &ws);
}
