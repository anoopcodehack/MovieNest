import { getFavorites, saveFavorites, clearFavorites } from "./localStorage";

describe("localStorage utilities", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("getFavorites returns empty array when nothing is stored", () => {
    expect(getFavorites()).toEqual([]);
  });

  test("getFavorites safely recovers from corrupted JSON", () => {
    localStorage.setItem("favorites", "{bad-json");
    expect(getFavorites()).toEqual([]);
  });

  test("saveFavorites persists and retrieves movie items", () => {
    const mockMovies = [{ id: 101, title: "Inception" }];
    saveFavorites(mockMovies);
    expect(getFavorites()).toEqual(mockMovies);
  });

  test("clearFavorites removes stored favorites", () => {
    saveFavorites([{ id: 101, title: "Inception" }]);
    clearFavorites();
    expect(getFavorites()).toEqual([]);
  });
});
