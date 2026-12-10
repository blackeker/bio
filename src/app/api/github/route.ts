import { NextResponse } from "next/server";
import { bioConfig } from "@/config/bio";

export interface GitHubRepo {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  updated_at: string;
}

export interface GitHubData {
  username: string;
  name: string;
  avatarUrl: string;
  bio: string;
  publicRepos: number;
  followers: number;
  following: number;
  repos: GitHubRepo[];
}

export async function GET() {
  const username = bioConfig.githubUsername;

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "Blackeker-Portfolio",
    };

    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, {
        headers,
        next: { revalidate: 3600 },
      }),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=4`, {
        headers,
        next: { revalidate: 3600 },
      }),
    ]);

    if (!userRes.ok) {
      throw new Error(`GitHub user fetch failed: ${userRes.status}`);
    }

    const userData = await userRes.json();
    let reposData: any[] = [];
    if (reposRes.ok) {
      reposData = await reposRes.json();
    }

    const result: GitHubData = {
      username: userData.login || username,
      name: userData.name || "Blackeker",
      avatarUrl: userData.avatar_url || "https://avatars.githubusercontent.com/u/203359836?v=4",
      bio: userData.bio || "Student",
      publicRepos: userData.public_repos || 4,
      followers: userData.followers || 0,
      following: userData.following || 0,
      repos: (reposData || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        html_url: r.html_url,
        description: r.description || "Açık kaynaklı proje ve kod deposu.",
        stargazers_count: r.stargazers_count || 0,
        forks_count: r.forks_count || 0,
        language: r.language || "TypeScript",
        updated_at: r.updated_at,
      })),
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching GitHub data:", error);
    return NextResponse.json(
      { error: "GitHub verisi şu anda alınamıyor." },
      { status: 502 }
    );
  }
}
