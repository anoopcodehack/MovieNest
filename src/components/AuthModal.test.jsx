import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AuthModal from "./AuthModal";
import { useAuth } from "../context/AuthContext";

jest.mock("../context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

describe("AuthModal", () => {
  test("offers one-click account creation when login returns USER_NOT_FOUND", async () => {
    const err = new Error("No account found");
    err.status = 404;
    err.code = "USER_NOT_FOUND";

    const login = jest.fn().mockRejectedValue(err);
    const register = jest.fn().mockResolvedValue({
      id: "u1",
      name: "alex",
      email: "alex@gmail.com",
    });

    useAuth.mockReturnValue({ login, register });
    const onClose = jest.fn();

    render(<AuthModal isOpen={true} onClose={onClose} />);

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "alex@gmail.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 6 characters"), {
      target: { value: "password123" },
    });

    const signInButtons = screen.getAllByRole("button", { name: "Sign In" });
    fireEvent.click(signInButtons[signInButtons.length - 1]);

    const quickBtn = await screen.findByRole("button", {
      name: /Create & Sign In with alex@gmail\.com/i,
    });
    fireEvent.click(quickBtn);

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith({
        name: "alex",
        email: "alex@gmail.com",
        password: "password123",
      });
    });
    expect(onClose).toHaveBeenCalled();
  });
});
