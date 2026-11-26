export const MOCK_JOB = {
  jobId: 'job_demo_001',
  status: 'done',
  createdAt: '2026-11-25T12:00:00Z',
  config: { k: 5, windowSize: 4, threshold: 0.5, language: 'cpp' },
  files: [
    { id: 'f1', name: 'rahul_dijkstra.cpp', language: 'cpp', lines: 28 },
    { id: 'f2', name: 'aman_dijkstra.cpp', language: 'cpp', lines: 30 },
    { id: 'f3', name: 'priya_dijkstra.cpp', language: 'cpp', lines: 26 },
    { id: 'f4', name: 'neha_dijkstra.cpp', language: 'cpp', lines: 24 },
  ],
  matrix: [
    [1.0, 0.88, 0.21, 0.14],
    [0.88, 1.0, 0.19, 0.12],
    [0.21, 0.19, 1.0, 0.67],
    [0.14, 0.12, 0.67, 1.0],
  ],
  pairs: [
    {
      pairId: 'p1',
      fileA: { id: 'f1', name: 'rahul_dijkstra.cpp' },
      fileB: { id: 'f2', name: 'aman_dijkstra.cpp' },
      jaccard: 0.88,
      containment: 0.93,
      matchedTokens: 142,
      flagged: true,
    },
    {
      pairId: 'p2',
      fileA: { id: 'f3', name: 'priya_dijkstra.cpp' },
      fileB: { id: 'f4', name: 'neha_dijkstra.cpp' },
      jaccard: 0.67,
      containment: 0.74,
      matchedTokens: 98,
      flagged: true,
    },
    {
      pairId: 'p3',
      fileA: { id: 'f1', name: 'rahul_dijkstra.cpp' },
      fileB: { id: 'f3', name: 'priya_dijkstra.cpp' },
      jaccard: 0.21,
      containment: 0.25,
      matchedTokens: 31,
      flagged: false,
    },
    {
      pairId: 'p4',
      fileA: { id: 'f2', name: 'aman_dijkstra.cpp' },
      fileB: { id: 'f3', name: 'priya_dijkstra.cpp' },
      jaccard: 0.19,
      containment: 0.22,
      matchedTokens: 27,
      flagged: false,
    },
  ],
}

export const MOCK_PAIR_DETAILS = {
  p1: {
    pairId: 'p1',
    language: 'cpp',
    jaccard: 0.88,
    containment: 0.93,
    fileA: {
      name: 'rahul_dijkstra.cpp',
      code: `#include <bits/stdc++.h>
using namespace std;

vector<int> dijkstra(int n, vector<vector<pair<int,int>>>& adj, int src) {
    vector<int> dist(n, 1e9);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
    },
    fileB: {
      name: 'aman_dijkstra.cpp',
      code: `#include <bits/stdc++.h>
using namespace std;

vector<int> shortestPath(int vertices, vector<vector<pair<int,int>>>& graph, int startNode) {
    vector<int> distance(vertices, 1e9);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> minHeap;
    distance[startNode] = 0;
    minHeap.push({0, startNode});
    while (!minHeap.empty()) {
        auto [currDist, node] = minHeap.top();
        minHeap.pop();
        if (currDist > distance[node]) continue;
        for (auto [nextNode, weight] : graph[node]) {
            if (distance[node] + weight < distance[nextNode]) {
                distance[nextNode] = distance[node] + weight;
                minHeap.push({distance[nextNode], nextNode});
            }
        }
    }
    return distance;
}`,
    },
    matches: [
      { id: 1, rangeA: [4, 8], rangeB: [4, 8] },
      { id: 2, rangeA: [9, 19], rangeB: [9, 19] },
    ],
    aiExplanation:
      'Both files implement identical Dijkstra logic with a min-heap. Identifiers were systematically renamed (dist -> distance, pq -> minHeap, adj -> graph), while control flow and token structure remain 93% identical.',
  },
}