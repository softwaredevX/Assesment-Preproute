import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import loginIllustration from "../../assets/login.svg";
import logo from "../../assets/logo.svg";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { loginThunk } from "../../redux/thunks/authThunks";

type LoginFormValues = {
  userId: string;
  password: string;
};

function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isLoading, error } = useAppSelector((state) => state.auth);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: {
      userId: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await dispatch(loginThunk(data)).unwrap();
      navigate("/dashboard");
    } catch {
      // Error is already handled in redux state
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#edf1f7] p-4 sm:p-6">
      <section className="grid w-full max-w-[1280px] overflow-hidden rounded-sm border border-[#8e97a8] bg-white lg:min-h-[calc(100vh-3rem)] lg:grid-cols-2">
        <div className="relative hidden items-center justify-center border-r border-[#8e97a8] bg-[#edf1f7] px-10 py-12 lg:flex">
          <img
            src={loginIllustration}
            alt=""
            className="h-auto w-full max-w-[467px] object-contain"
          />
        </div>

        <div className="flex min-h-[min(100vh-2rem,640px)] items-center justify-center bg-white px-8 py-12 sm:px-12 lg:min-h-0 lg:px-14 xl:px-20">
          <div className="w-full max-w-[400px]">
            <img src={logo} alt="PrepRoute" className="h-10 w-auto" />

            <h1 className="mt-8 text-[32px] font-semibold leading-tight text-[#2f3643]">
              Login
            </h1>
            <p className="mt-2 text-sm text-[#7a8496]">
              Use your company provided Login credentials
            </p>

            <form
              className="mt-8 space-y-6"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              {error && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <label className="block">
                <span className="mb-2 block text-xl font-semibold text-[#3a4352]">
                  User ID
                </span>
                <input
                  type="text"
                  placeholder="Text Input"
                  {...register("userId", {
                    required: "User ID is required",
                    minLength: {
                      value: 3,
                      message: "User ID must be at least 3 characters",
                    },
                  })}
                  className="h-12 w-full rounded-md border border-[#d8dce5] bg-white px-4 text-base text-[#1f2937] placeholder:text-[#c4c9d4] outline-none transition focus:border-[#5a82e3] focus:ring-2 focus:ring-[#5a82e3]/20"
                />
                {errors.userId && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.userId.message}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="mb-2 block text-xl font-semibold text-[#3a4352]">
                  Password
                </span>
                <input
                  type="password"
                  placeholder="Enter Password"
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters",
                    },
                  })}
                  className="h-12 w-full rounded-md border border-[#d8dce5] bg-white px-4 text-base text-[#1f2937] placeholder:text-[#c4c9d4] outline-none transition focus:border-[#5a82e3] focus:ring-2 focus:ring-[#5a82e3]/20"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.password.message}
                  </p>
                )}
              </label>

              <div className="pt-1">
                <button
                  type="button"
                  className="text-sm font-medium text-[#5a82e3] hover:text-[#4f78de]"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full rounded-md bg-[#5a82e3] text-base font-semibold text-white transition hover:bg-[#4f78de] focus:outline-none focus:ring-2 focus:ring-[#5a82e3] focus:ring-offset-2 disabled:opacity-70"
              >
                {isLoading ? "Logging in..." : "Login"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;
