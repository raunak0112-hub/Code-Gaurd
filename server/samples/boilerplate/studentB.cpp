#include <bits/stdc++.h>
using namespace std;

#define ll long long
#define pb push_back

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    vector<int> arr(n);

    for (int i = 0; i < n; i++) {
        cin >> arr[i];
    }

    int maximum = arr[0];

    for (int x : arr) {
        if (x > maximum) {
            maximum = x;
        }
    }

    cout << maximum;

    return 0;
}
