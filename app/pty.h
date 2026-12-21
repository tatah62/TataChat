#include <sys/types.h>
// 터미널(pty)로 프로그램 실행. 성공하면 master fd, 실패하면 -1
int tv_spawn(const char *cwd, char *const argv[], char *const envp[], unsigned short cols, unsigned short rows, pid_t *pid_out);
int tv_resize(int fd, unsigned short cols, unsigned short rows);
