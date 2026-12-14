import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  EventsSkeleton,
  FeedSkeleton,
  GroupSkeleton,
  GroupsTabSkeleton,
  PetSkeleton,
  ProfileSkeleton,
  RankingSkeleton,
  ShoesSkeleton,
} from "@/components/skeletons";

afterEach(cleanup);

describe("esqueletos de carregamento", () => {
  it.each([
    [FeedSkeleton, "Carregando o feed"],
    [RankingSkeleton, "Carregando o ranking"],
    [GroupsTabSkeleton, "Carregando os grupos"],
    [ProfileSkeleton, "Carregando o perfil"],
    [EventsSkeleton, "Carregando os eventos"],
    [ShoesSkeleton, "Carregando os tênis"],
    [PetSkeleton, "Carregando o pet"],
    [GroupSkeleton, "Carregando o grupo"],
  ])("anuncia o carregamento para leitores de tela (%#)", (Component, label) => {
    render(<Component />);
    expect(screen.getByRole("status")).toHaveTextContent(label);
  });

  it("usa o brilho que para com \"reduzir movimento\" e esconde os blocos do leitor de tela", () => {
    const { container } = render(<FeedSkeleton count={1} />);
    const blocks = container.querySelectorAll(".shimmer-sweep");
    expect(blocks.length).toBeGreaterThan(0);
    expect(container.querySelector(".animate-pulse")).toBeNull();
    expect(container.querySelector("[aria-hidden]")).toContainElement(blocks[0] as HTMLElement);
  });
});
