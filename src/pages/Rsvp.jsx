import { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import { auth } from "../firebase";
import emailjs from "@emailjs/browser";
import { useNavigate } from "react-router-dom";

export default function Rsvp() {
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    willAttend: "",
    guestCount: 0,
  });

  const [familyNames, setFamilyNames] = useState([]);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const ADMIN_EMAIL = "alfredpioquid052702@gmail.com";
  const normalizeName = (name) =>
    (name || "").trim().toLowerCase().replace(/\s+/g, " ");
  // const [existingKeys, setExistingKeys] = useState([]);
  const [adminBlocked, setAdminBlocked] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const handleGuestCount = (count) => {
    let number = parseInt(count) || 0;

    // limit additional guests only
    if (number > 6) number = 6;
    if (number < 0) number = 0;

    setFormData((prev) => ({
      ...prev,
      guestCount: number,
    }));

    setFamilyNames((prev) => {
      const updated = [...prev];

      while (updated.length < number) {
        updated.push("");
      }

      return updated.slice(0, number);
    });
  };

  const handleNameChange = (index, value) => {
    const updated = [...familyNames];
    updated[index] = value;
    setFamilyNames(updated);
  };

  const buildGuestKey = (name) => {
    return (name || "")
      .toLowerCase()
      .trim()
      .split(" ")
      .filter(Boolean)
      .sort()
      .join("-");
  };

  const buildEmailKey = (email) => {
    return (email || "").trim().toLowerCase();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.willAttend) {
      setErrors({
        willAttend: "Please select an option.",
      });
      return;
    }

    const user = auth.currentUser;

    if (user?.email === ADMIN_EMAIL) {
      alert("Admin cannot submit RSVP");
      return;
    }

    const mainKey = buildGuestKey(formData.name);

    const companionKeys = familyNames.map(buildGuestKey).filter(Boolean);

    const allKeys = [mainKey, ...companionKeys];

    const emailKey = buildEmailKey(formData.email);

    // INTERNAL DUPLICATES
    if (new Set(allKeys).size !== allKeys.length) {
      setError("Duplicate names detected in the form.");
      return;
    }

    try {
      setLoading(true);

      // CHECK IF EMAIL ALREADY EXISTS
      const emailRef = doc(db, "registeredEmails", emailKey);

      const emailSnap = await getDoc(emailRef);

      if (emailSnap.exists()) {
        setError("This email address already submitted an RSVP.");

        setLoading(false);
        return;
      }

      // CHECK IF ANY KEY ALREADY EXISTS
      for (const key of allKeys) {
        const guestRef = doc(db, "registeredGuests", key);

        const guestSnap = await getDoc(guestRef);

        if (guestSnap.exists()) {
          setError("This guest or companion already submitted an RSVP.");

          setLoading(false);
          return;
        }
      }

      // GENERATE RSVP CODE
      const rsvpCode = `RSVP-${Date.now().toString().slice(-6)}`;

      const emailParams = {
        guest_name: formData.name,

        guest_email: formData.email,

        rsvp_code: rsvpCode,

        attendance: formData.willAttend,

        guest_count: formData.willAttend === "yes" ? 1 + familyNames.length : 0,

        companions:
          familyNames.length > 0 ? familyNames.join(", ") : "No companions",
      };

      const templateId =
        formData.willAttend === "yes" ? "template_jnw01pf" : "template_nvb0gfu";

      try {
        await emailjs.send(
          "service_k0hj9pp",
          templateId,
          emailParams,
          "Qv-MwRcFhX2Qhhl8x",
        );
      } catch (err) {
        console.error("EmailJS failed:", err);
      }

      // SAVE RSVP
      await addDoc(collection(db, "rsvps"), {
        ...formData,
        rsvpCode,
        familyNames: formData.willAttend === "yes" ? familyNames : [],
        createdAt: serverTimestamp(),
      });

      // CREATE UNIQUE LOCKS
      for (const key of allKeys) {
        await setDoc(doc(db, "registeredGuests", key), {
          createdAt: serverTimestamp(),
        });
      }

      // CREATE EMAIL LOCK
      await setDoc(doc(db, "registeredEmails", emailKey), {
        createdAt: serverTimestamp(),
      });

      setSuccess(true);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   const fetchKeys = async () => {
  //     try {
  //       const snapshot = await getDocs(collection(db, "registeredGuests"));

  //       const keys = snapshot.docs.map((doc) => doc.id);

  //       setExistingKeys(keys);
  //     } catch (err) {
  //       console.error("Failed to fetch guest keys:", err);
  //     }
  //   };

  //   fetchKeys();
  // }, []);

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
      setSuccess(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!error) return;

    const timer = setTimeout(() => {
      setError("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [error]);

  // useEffect(() => {
  //   const fetchNames = async () => {
  //     try {
  //       const snapshot = await getDocs(collection(db, "rsvps"));

  //       const names = [];

  //       snapshot.docs.forEach((doc) => {
  //         const data = doc.data();

  //         // main name
  //         if (data.name) names.push(normalizeName(data.name));

  //         // family names
  //         if (Array.isArray(data.familyNames)) {
  //           data.familyNames.forEach((n) => names.push(normalizeName(n)));
  //         }
  //       });

  //       setExistingNames(names);
  //     } catch (err) {
  //       console.error("Failed to fetch existing names:", err);
  //     }
  //   };

  //   fetchNames();
  // }, []);

  return (
    <section className="relative overflow-hidden py-40 px-4 sm:px-6 lg:px-8 text-center bg-[#efe1c6]">
      {/* PAPER GRAIN */}
      <div className="absolute inset-0 opacity-[0.05] bg-[radial-gradient(#000_0.5px,transparent_0.5px)] bg-[size:10px_10px]" />

      {/* CANDLE GLOW TOP LEFT */}
      <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-amber-200/30 blur-3xl rounded-full pointer-events-none" />

      {/* CANDLE GLOW BOTTOM RIGHT */}
      <div className="absolute bottom-0 right-0 w-[350px] h-[350px] bg-orange-300/20 blur-3xl rounded-full pointer-events-none" />
      {/* FLOATING DUST PARTICLES */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <span
            key={i}
            className="absolute w-1 h-1 bg-amber-700/40 rounded-full animate-pulse"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          />
        ))}
      </div>
      <div className="relative z-10 max-w-xl mx-auto bg-[#f3e7cf]/75 backdrop-blur-[2px] border border-[#c7a97b] shadow-[0_10px_40px_rgba(0,0,0,0.18)] rounded-[2rem] p-8">
        {adminBlocked && (
          <div className="mb-6 bg-red-500/20 border border-red-400 text-red-200 p-3 rounded-xl">
            Admin is not allowed to submit RSVP 🚫
          </div>
        )}
        {error && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
            <div className="bg-[#2b1d1d] border border-red-400/40 text-center text-white px-8 py-6 rounded-2xl shadow-2xl animate-[fadeIn_0.2s_ease-out] max-w-sm w-full mx-4">
              <div className="text-3xl mb-2">⚠️</div>

              <p className="text-xl font-semibold text-red-300">Oops!</p>

              <p className="text-sm text-gray-300 mt-2">{error}</p>

              <button
                onClick={() => setError("")}
                className="mt-5 px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 transition text-white"
              >
                Close
              </button>
            </div>

            <style>
              {`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}
            </style>
          </div>
        )}
        <h2 className="text-3xl sm:text-4xl font-semibold mb-2 text-white">
          RSVP
        </h2>
        <p className="text-[#8b6a3f] tracking-[0.4em] uppercase text-xs mb-3">
          XXV • VI • MMXXVI
        </p>
        <div className="flex items-center justify-center gap-4 my-2">
          <div className="h-px w-20 bg-[#8b6a3f]" />

          <span className="text-[#8b6a3f] text-2xl">❦</span>

          <div className="h-px w-20 bg-[#8b6a3f]" />
        </div>

        <p className="text-[#5c4033] italic mb-2 text-lg px-2">
          We'd love to celebrate this special day with you.
        </p>

        {success && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-[#2b1d1d] border border-green-400/40 text-center text-white px-8 py-6 rounded-2xl shadow-2xl animate-[fadeIn_0.2s_ease-out] max-w-sm w-full mx-4">
              <div className="text-3xl mb-2">💖</div>

              <p className="text-2xl font-semibold text-green-300">
                RSVP Submitted!
              </p>

              <p className="text-sm text-gray-300 mt-2">
                Thank you! Your response has been recorded.
              </p>

              <button
                onClick={() => setSuccess(false)}
                className="mt-5 px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 transition text-white"
              >
                Close
              </button>
            </div>

            <style>
              {`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}
            </style>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex flex-col mt-2 gap-4 text-white"
        >
          {/* Name */}
          <input
            type="text"
            placeholder="RSVP Name"
            value={formData.name}
            onChange={(e) =>
              setFormData({
                ...formData,
                name: e.target.value,
              })
            }
            className="w-full p-3 rounded-xl bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] placeholder:text-gray-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
            required
          />

          {/* Email */}
          <input
            type="email"
            placeholder="Email Address"
            value={formData.email}
            onChange={(e) =>
              setFormData({
                ...formData,
                email: e.target.value,
              })
            }
            className="w-full p-3 rounded-xl bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] placeholder:text-gray-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
            required
          />

          {/* Attendance */}
          <div className="text-left">
            <label className="block mb-3 text-sm text-black">
              Will you attend the wedding?
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    willAttend: "yes",
                  })
                }
                className={`p-3 rounded-xl border transition-all duration-200 ${
                  formData.willAttend === "yes"
                    ? "bg-[#6b3e2e] border-black text-white"
                    : "bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] hover:bg-[#8a533d] hover:text-white"
                }`}
              >
                Yes, gladly! 💖
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormData({
                    ...formData,
                    willAttend: "no",
                    guestCount: 0,
                  });

                  setFamilyNames([]);
                }}
                className={`p-3 rounded-xl border transition-all duration-200 ${
                  formData.willAttend === "no"
                    ? "bg-[#6b3e2e] border-black text-white"
                    : "bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] hover:bg-[#8a533d] hover:text-white"
                }`}
              >
                Sorry, I can't attend
              </button>
            </div>
            {errors.willAttend && (
              <p className="mt-2 text-sm text-stone-200">{errors.willAttend}</p>
            )}
          </div>

          {/* ONLY SHOW IF YES */}
          {formData.willAttend === "yes" && (
            <>
              {/* Guest Count */}
              <div className="text-left">
                <label className="block mb-3 text-sm text-black">
                  How many additional companion(s) will attend?
                </label>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleGuestCount(num)}
                      className={`p-3 rounded-xl border font-medium transition-all duration-200 ${
                        formData.guestCount === num
                          ? "bg-[#6b3e2e] border-black text-white"
                          : "bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] hover:bg-[#8a533d] hover:text-white"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleGuestCount(0)}
                  className={`mt-3 w-full p-3 rounded-xl border transition-all duration-200 ${
                    formData.guestCount === 0
                      ? "bg-[#6b3e2e] border-black text-white"
                      : "bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] hover:bg-[#8a533d] hover:text-white"
                  }`}
                >
                  No Additional Companion(s)
                </button>
              </div>

              {/* Companion Names */}
              {formData.guestCount > 0 && (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-left text-black">
                    Please enter the full name(s) of your companion(s)
                  </p>

                  {familyNames.map((name, index) => (
                    <input
                      key={index}
                      type="text"
                      placeholder={`Companion ${index + 1} Full Name`}
                      value={name}
                      onChange={(e) => handleNameChange(index, e.target.value)}
                      className="w-full p-3 rounded-xl bg-[#f3e7cf] text-[#2b1d17] border border-[#b8945c] placeholder:text-gray-700 focus:outline-none focus:ring-2 focus:ring-rose-400"
                      required
                    />
                  ))}
                </div>
              )}
            </>
          )}
          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="relative overflow-hidden bg-gradient-to-b from-[#7a4632] to-[#4a2418] border border-[#2e120b] shadow-[0_8px_25px_rgba(0,0,0,0.25)] hover:scale-[1.02] disabled:opacity-50 transition-all duration-300 text-white py-3 rounded-full font-medium mt-2 tracking-wide"
          >
            {loading ? "Submitting..." : "Submit RSVP"}
          </button>
        </form>
      </div>
    </section>
  );
}
