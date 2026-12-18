import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { AuthProvider } from "./AuthContext";
import { FavoritesProvider, useFavorites } from "./FavoritesContext";
import { getCurrentUser } from "../api/auth";
import { fetchFavorites, addFavoriteApi, removeFavoriteApi } from "../api/favorites";

jest.mock("../api/auth", () => ({
  getCurrentUser: jest.fn(),
  loginUser: jest.fn(),
  registerUser: jest.fn(),
  logoutUser: jest.fn(),
}));

jest.mock("../api/favorites", () => ({
  fetchFavorites: jest.fn(),
  addFavoriteApi: jest.fn(),
  syncFavoritesApi: jest.fn(),
  removeFavoriteApi: jest.fn(),
}));

function TestHarness() {
  const { favorites, addFavorite, removeFavorite } = useFavorites();
  return (
    <div>
      <span data-testid="count">{favorites.length}</span>
      <button
        type="button"
        onClick={() => addFavorite({ id: 42, title: "Interstellar" })}
      >
        Add
      </button>
      <button type="button" onClick={() => removeFavorite(42)}>
        Remove
      </button>
    </div>
  );
}

describe("FavoritesContext", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("persists guest favorites to localStorage and syncs across storage events", async () => {
    getCurrentUser.mockRejectedValue(new Error("Unauthorized"));

    render(
      <AuthProvider>
        <FavoritesProvider>
          <TestHarness />
        </FavoritesProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("count")).toHaveTextContent("0");
    });

    fireEvent.click(screen.getByText("Add"));
    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(JSON.parse(localStorage.getItem("favorites"))).toHaveLength(1);

    act(() => {
      localStorage.setItem(
        "favorites",
        JSON.stringify([
          { id: 1, title: "A" },
          { id: 2, title: "B" },
        ])
      );
      window.dispatchEvent(
        new StorageEvent("storage", { key: "favorites" })
      );
    });

    expect(screen.getByTestId("count")).toHaveTextContent("2");
  });

  test("loads and mutates server favorites when authenticated", async () => {
    getCurrentUser.mockResolvedValue({
      user: { id: "u1", name: "Anoop", email: "anoop@example.com" },
    });
    fetchFavorites.mockResolvedValue({
      favorites: [{ id: 99, title: "Dune" }],
    });
    addFavoriteApi.mockResolvedValue({
      favorite: { id: 42, title: "Interstellar" },
    });
    removeFavoriteApi.mockResolvedValue({ ok: true });

    render(
      <AuthProvider>
        <FavoritesProvider>
          <TestHarness />
        </FavoritesProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("count")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByText("Add"));
    await waitFor(() => {
      expect(addFavoriteApi).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 42,
          title: "Interstellar",
        })
      );
    });
    expect(screen.getByTestId("count")).toHaveTextContent("2");

    fireEvent.click(screen.getByText("Remove"));
    await waitFor(() => {
      expect(removeFavoriteApi).toHaveBeenCalledWith(42, "movie");
    });
    expect(screen.getByTestId("count")).toHaveTextContent("1");
  });
});
