import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CommandPalette from "./CommandPalette";
import { searchMovies } from "../api/tmdb";

const mockNavigate = jest.fn();

jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

jest.mock("../api/tmdb", () => ({
  searchMovies: jest.fn(),
}));

describe("CommandPalette", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders more than 8 results, loads additional pages, and navigates on click", async () => {
    const page1Results = Array.from({ length: 12 }, (_, i) => ({
      id: i + 1,
      title: `Movie ${i + 1}`,
      media_type: "movie",
      release_date: "2024-01-01",
      vote_average: 7.5,
    }));

    const page2Results = [
      {
        id: 13,
        title: "Movie 13",
        media_type: "movie",
        release_date: "2024-05-01",
        vote_average: 8.1,
      },
    ];

    searchMovies
      .mockResolvedValueOnce({
        page: 1,
        total_pages: 2,
        total_results: 13,
        results: page1Results,
      })
      .mockResolvedValueOnce({
        page: 2,
        total_pages: 2,
        total_results: 13,
        results: page2Results,
      });

    const onClose = jest.fn();
    render(<CommandPalette isOpen={true} onClose={onClose} />);

    const input = screen.getByPlaceholderText(/Type a movie, TV show/i);
    fireEvent.change(input, { target: { value: "Movie" } });

    await waitFor(() => {
      expect(screen.getByText("Movie 12")).toBeInTheDocument();
    });

    expect(screen.getByText("Showing 12 of 13 results")).toBeInTheDocument();

    const loadMoreBtn = screen.getByRole("button", {
      name: /Load more results/i,
    });
    fireEvent.click(loadMoreBtn);

    await waitFor(() => {
      expect(screen.getByText("Movie 13")).toBeInTheDocument();
    });

    expect(searchMovies).toHaveBeenNthCalledWith(
      1,
      "Movie",
      1,
      expect.objectContaining({ signal: expect.any(Object) })
    );
    expect(searchMovies).toHaveBeenNthCalledWith(2, "Movie", 2);

    fireEvent.click(screen.getByText("Movie 13"));
    expect(mockNavigate).toHaveBeenCalledWith("/movie/13");
    expect(onClose).toHaveBeenCalled();
  });
});
