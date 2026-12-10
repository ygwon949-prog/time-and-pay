"use client";

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { getTodayYMD } from "@/lib/date";
import {
  getFirebaseAnalytics,
  getFirebaseClient,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  FirestoreRepository,
  LocalDemoRepository,
  type DataRepository,
} from "@/lib/repository";
import type { AppUser } from "@/types";

const DEMO_SESSION_KEY = "time-and-pay-demo-active";

interface AppSessionContextValue {
  user: AppUser | null;
  authLoading: boolean;
  firebaseEnabled: boolean;
  repository: DataRepository | null;
  today: string;
  dataVersion: number;
  bumpDataVersion: () => void;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  resetDemoData: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  updateUserProfile: (updates: {
    username: string;
    photoURL: string | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AppSessionContext = createContext<AppSessionContextValue | null>(null);

const DEMO_USER: AppUser = {
  uid: "demo-user",
  email: "demo@timeandpay.local",
  username: "샘플 체험 사용자",
  displayName: "샘플 체험 사용자",
  photoURL: null,
  authPhotoURL: null,
  isDemo: true,
};

function mapFirebaseUser(
  fbUser: FirebaseUser,
  profile?: { username: string; photoURL: string | null; email?: string | null },
): AppUser {
  const defaultUsername =
    fbUser.displayName?.trim() || fbUser.email?.split("@")[0] || "사용자";
  const username = profile?.username?.trim() || defaultUsername;
  const photoURL = profile !== undefined ? profile.photoURL : (fbUser.photoURL ?? null);
  return {
    uid: fbUser.uid,
    email: profile?.email ?? fbUser.email ?? null,
    username,
    displayName: username,
    photoURL,
    authPhotoURL: fbUser.photoURL ?? null,
    isDemo: false,
  };
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-email":
      return "올바른 이메일 형식을 입력해 주세요.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "이메일 또는 비밀번호가 올바르지 않습니다.";
    case "auth/email-already-in-use":
      return "이미 가입된 이메일 주소입니다.";
    case "auth/weak-password":
      return "비밀번호는 8자 이상으로 설정해 주세요.";
    case "auth/popup-closed-by-user":
      return "Google 로그인 창이 닫혔습니다.";
    case "auth/operation-not-allowed":
      return "Firebase Console에서 해당 로그인 방식이 활성화되지 않았습니다.";
    case "auth/unauthorized-domain":
      return "현재 도메인이 Firebase 인증 허용 도메인에 등록되지 않았습니다.";
    case "auth/account-exists-with-different-credential":
      return "이미 다른 로그인 방식으로 가입된 이메일입니다.";
    case "auth/network-request-failed":
      return "네트워크 연결을 확인한 뒤 다시 시도해 주세요.";
    case "auth/too-many-requests":
      return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    default:
      return "인증 처리 중 오류가 발생했습니다. 설정을 확인해 주세요.";
  }
}

export function AppSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [today, setToday] = useState<string>("");
  const [dataVersion, setDataVersion] = useState(0);
  const firebaseEnabled = isFirebaseConfigured();

  const demoRepo = useMemo(() => new LocalDemoRepository(), []);

  useEffect(() => {
    startTransition(() => {
      setToday(getTodayYMD());
    });

    const fb = getFirebaseClient();
    const hasDemoSession = () => {
      try {
        return window.localStorage.getItem(DEMO_SESSION_KEY) === "1";
      } catch {
        return false;
      }
    };

    if (!fb) {
      startTransition(() => {
        setUser(hasDemoSession() ? DEMO_USER : null);
        setAuthLoading(false);
      });
      return;
    }

    // Initialize Firebase Analytics lazily in supported browser environments
    void getFirebaseAnalytics();

    // Check redirect result silently (mobile Google sign-in fallback)
    getRedirectResult(fb.auth)
      .then((result) => {
        if (result?.user && typeof window !== "undefined" && window.location.pathname === "/") {
          window.location.replace("/dashboard");
        }
      })
      .catch(() => {});

    let activeRun = 0;

    const unsub = onAuthStateChanged(fb.auth, (fbUser) => {
      const runId = ++activeRun;
      if (fbUser) {
        try {
          window.localStorage.removeItem(DEMO_SESSION_KEY);
        } catch {
          // ignore
        }

        const repo = new FirestoreRepository(fb.db, fbUser.uid);
        const seedUsername =
          fbUser.displayName?.trim() || fbUser.email?.split("@")[0] || "사용자";

        void repo
          .ensureUserProfile({
            uid: fbUser.uid,
            email: fbUser.email ?? null,
            username: seedUsername,
            photoURL: fbUser.photoURL ?? null,
          })
          .then((profile) => {
            if (runId !== activeRun) return;
            startTransition(() => {
              setUser(mapFirebaseUser(fbUser, profile));
              setAuthLoading(false);
            });
          })
          .catch(() => {
            if (runId !== activeRun) return;
            startTransition(() => {
              setUser(mapFirebaseUser(fbUser));
              setAuthLoading(false);
            });
          });
      } else {
        startTransition(() => {
          if (hasDemoSession()) {
            setUser(DEMO_USER);
          } else {
            setUser(null);
          }
          setAuthLoading(false);
        });
      }
    });

    return () => {
      activeRun++;
      unsub();
    };
  }, []);

  const userUid = user?.uid ?? null;
  const userIsDemo = user?.isDemo ?? false;

  const repository = useMemo<DataRepository | null>(() => {
    if (!userUid) return null;
    if (userIsDemo) return demoRepo;
    const fb = getFirebaseClient();
    if (!fb) return demoRepo;
    return new FirestoreRepository(fb.db, userUid);
  }, [userUid, userIsDemo, demoRepo]);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const enterDemoMode = useCallback(() => {
    try {
      window.localStorage.setItem(DEMO_SESSION_KEY, "1");
    } catch {
      // ignore
    }
    setUser(DEMO_USER);
    setDataVersion((v) => v + 1);
  }, []);

  const exitDemoMode = useCallback(() => {
    try {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // ignore
    }
    setUser(null);
  }, []);

  const resetDemoData = useCallback(async () => {
    await demoRepo.resetSampleData();
    setDataVersion((v) => v + 1);
  }, [demoRepo]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const fb = getFirebaseClient();
    if (!fb) {
      throw new Error(
        "Firebase 환경변수가 설정되지 않았습니다. .env.local을 설정하거나 샘플 체험 모드를 이용해 주세요.",
      );
    }
    try {
      await signInWithEmailAndPassword(fb.auth, email, password);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    const fb = getFirebaseClient();
    if (!fb) {
      throw new Error(
        "Firebase 환경변수가 설정되지 않았습니다. .env.local을 설정하거나 샘플 체험 모드를 이용해 주세요.",
      );
    }
    try {
      await createUserWithEmailAndPassword(fb.auth, email, password);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    const fb = getFirebaseClient();
    if (!fb) {
      throw new Error("Firebase 환경변수가 설정되지 않았습니다.");
    }
    try {
      await sendPasswordResetEmail(fb.auth, email);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const fb = getFirebaseClient();
    if (!fb) {
      throw new Error(
        "Firebase 환경변수가 설정되지 않았습니다. .env.local을 설정하거나 샘플 체험 모드를 이용해 주세요.",
      );
    }
    try {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      if (isMobile) {
        await signInWithRedirect(fb.auth, fb.googleProvider);
      } else {
        await signInWithPopup(fb.auth, fb.googleProvider);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(fb.auth, fb.googleProvider);
        return;
      }
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const updateUserProfile = useCallback(
    async (updates: { username: string; photoURL: string | null }) => {
      if (!user || user.isDemo || !repository) {
        throw new Error("로그인 사용자만 프로필을 수정할 수 있습니다.");
      }
      const saved = await repository.updateUserProfile({
        username: updates.username,
        photoURL: updates.photoURL,
        email: user.email,
      });
      setUser((prev) =>
        prev
          ? {
              ...prev,
              username: saved.username,
              displayName: saved.username,
              photoURL: saved.photoURL,
            }
          : prev,
      );
    },
    [user, repository],
  );

  const logout = useCallback(async () => {
    try {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // ignore
    }
    const fb = getFirebaseClient();
    if (fb && user && !user.isDemo) {
      await signOut(fb.auth);
    }
    setUser(null);
  }, [user]);

  return (
    <AppSessionContext.Provider
      value={{
        user,
        authLoading,
        firebaseEnabled,
        repository,
        today,
        dataVersion,
        bumpDataVersion,
        enterDemoMode,
        exitDemoMode,
        resetDemoData,
        signInWithEmail,
        signUpWithEmail,
        sendResetEmail,
        signInWithGoogle,
        updateUserProfile,
        logout,
      }}
    >
      {children}
    </AppSessionContext.Provider>
  );
}

export function useAppSession() {
  const ctx = useContext(AppSessionContext);
  if (!ctx) throw new Error("useAppSession must be used inside AppSessionProvider");
  return ctx;
}
