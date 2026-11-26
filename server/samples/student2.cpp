int fact(int x) {
    int ans = 1;

    for (int j = 1; j <= x; j++) {
        ans = ans * j;
    }

    return ans;
}