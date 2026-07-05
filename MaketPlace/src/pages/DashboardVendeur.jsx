import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import axios from "axios";
import {
  faBoxOpen,
  faTrash,
  faChartLine,
  faCoins,
  faTag,
  faPlus,
  faUser,
  faBars,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

const API_BASE = "http://localhost:5283";

export default function DashboardVendeur() {
  const [produits, setProduits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtre, setFiltre] = useState("tous");
  const [confirmerSuppression, setConfirmerSuppression] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setUser(null);
      setAuthReady(true);
      setLoading(false);
      return;
    }

    const fetchDashboard = async () => {
      try {
        const [userRes, annoncesRes] = await Promise.all([
          axios.get(`${API_BASE}/api/User/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_BASE}/api/annonce`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const currentUser = userRes.data;
        const allProducts = Array.isArray(annoncesRes.data) ? annoncesRes.data : [];

        const userProducts = allProducts.filter((item) => {
          const owner = item.proprietaire || item.owner || item.vendeur || item.user;
          const ownerId = owner?.id ?? owner?.userId ?? owner?.user?.id;
          const currentId = currentUser?.id ?? currentUser?.userId;

          if (ownerId == null || currentId == null) return true;
          return Number(ownerId) === Number(currentId);
        });

        const mapped = userProducts.map((item) => ({
          id: item.id,
          nom: item.titre,
          prix: Number(item.prix) || 0,
          categorie: item.categorie || "Autre",
          lieu: item.proprietaire?.ville || "Non défini",
          image: item.photo,
          ventes: Number(item.ventes ?? item.vendus ?? item.nbVentes ?? 0) || 0,
          statut: item.statut || (item.estDisponible === false ? "inactif" : "actif"),
          gain: (Number(item.prix) || 0) * (Number(item.ventes ?? item.vendus ?? item.nbVentes ?? 0) || 0),
        }));

        setUser(currentUser);
        setProduits(mapped);
      } catch (err) {
        console.error("Erreur chargement du tableau de bord :", err);
        setError("Impossible de charger vos annonces pour le moment.");
      } finally {
        setAuthReady(true);
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const supprimerProduit = async (id) => {
    const token = localStorage.getItem("token");

    try {
      if (token) {
        await axios.delete(`${API_BASE}/api/annonce/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (err) {
      console.error("Erreur suppression produit :", err);
    } finally {
      setProduits((prev) => prev.filter((p) => p.id !== id));
      setConfirmerSuppression(null);
    }
  };

  const totalProduits = produits.length;
  const totalVentes = produits.reduce((a, p) => a + p.ventes, 0);
  const totalProfit = produits.reduce((a, p) => a + p.gain, 0);
  const produitsActifs = produits.filter((p) => p.statut === "actif").length;

  const produitsFiltres = produits.filter((p) => {
    if (filtre === "actif") return p.statut === "actif";
    if (filtre === "inactif") return p.statut === "inactif";
    return true;
  });

  const chartData = produits.length
    ? produits.map((p) => ({
        ...p,
        height: Math.max(10, (p.gain / Math.max(...produits.map((item) => item.gain), 1)) * 100),
      }))
    : [];

  if (!authReady) {
    return <div className="flex min-h-screen items-center justify-center">Vérification de votre session...</div>;
  }

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F7F9F7] font-sans">
      <Navbar user={user} setUser={setUser} />

      <div className="mx-auto max-w-6xl px-4 py-8">
        {loading && <div className="flex h-40 items-center justify-center">Chargement de votre tableau de bord...</div>}

        {!loading && error && <div className="mb-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}

        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-green-700">Tableau de bord vendeur</p>
            <h1 className="text-3xl font-bold text-gray-900">Bienvenue, {user.nom} {user.prenom}</h1>
          </div>

          <Link to="/creerannonce" className="inline-flex items-center justify-center rounded-full bg-green-700 px-4 py-2 text-white">
            <FontAwesomeIcon icon={faPlus} className="mr-2" /> Nouvelle annonce
          </Link>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi title="Produits" value={totalProduits} icon={faBoxOpen} />
          <Kpi title="Ventes" value={totalVentes} icon={faChartLine} />
          <Kpi title="Gains" value={`${totalProfit} FCFA`} icon={faCoins} />
          <Kpi title="Actifs" value={produitsActifs} icon={faTag} />
        </div>

        <div className="mb-6 flex flex-wrap gap-3">
          {[
            { key: "tous", label: "Tous" },
            { key: "actif", label: "Actifs" },
            { key: "inactif", label: "Inactifs" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFiltre(f.key)}
              className={`rounded-full px-4 py-2 font-semibold transition ${
                filtre === f.key ? "bg-green-700 text-white" : "bg-white text-gray-700 shadow"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mb-8 rounded-2xl bg-white p-5 shadow">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Graphique de vos gains</h2>
            <span className="text-sm text-gray-500">Estimation par annonce</span>
          </div>

          {chartData.length === 0 ? (
            <p className="text-gray-500">Aucune donnée pour le moment.</p>
          ) : (
            <div className="flex h-56 items-end gap-3 overflow-x-auto">
              {chartData.map((item) => (
                <div key={item.id} className="flex min-w-[4.375rem] flex-1 flex-col items-center">
                  <span className="mb-2 text-xs text-gray-500">{item.gain} FCFA</span>
                  <div className="flex h-40 w-full items-end rounded-xl bg-green-50 p-2">
                    <div className="w-full rounded-lg bg-green-600" style={{ height: `${item.height}%` }} />
                  </div>
                  <span className="mt-2 text-center text-xs text-gray-600">{item.nom}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white p-5 shadow">
          <h2 className="mb-4 text-xl font-semibold text-gray-900">Mes annonces</h2>

          {produitsFiltres.length === 0 ? (
            <p className="text-gray-500">Aucun produit à afficher pour ce filtre.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {produitsFiltres.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                  <img src={p.image} alt={p.nom} className="h-40 w-full object-cover" />
                  <div className="p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="font-bold text-gray-900">{p.nom}</h3>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${p.statut === "actif" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                        {p.statut}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">{p.categorie}</p>
                    <p className="mt-2 font-semibold text-green-700">{p.prix} FCFA</p>
                    <p className="text-sm text-gray-500">Ventes : {p.ventes}</p>
                    <p className="text-sm text-gray-500">Lieu : {p.lieu}</p>

                    <button onClick={() => setConfirmerSuppression(p.id)} className="mt-4 inline-flex items-center text-red-600">
                      <FontAwesomeIcon icon={faTrash} className="mr-2" /> Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {confirmerSuppression && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900">Supprimer cette annonce ?</h3>
              <p className="mt-2 text-gray-600">Cette action supprimera l’annonce de votre tableau de bord.</p>
              <div className="mt-5 flex justify-end gap-3">
                <button onClick={() => setConfirmerSuppression(null)} className="rounded-full bg-gray-100 px-4 py-2 text-gray-700">
                  Annuler
                </button>
                <button onClick={() => supprimerProduit(confirmerSuppression)} className="rounded-full bg-red-600 px-4 py-2 text-white">
                  Supprimer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Kpi({ title, value, icon }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <div className="mb-2 flex items-center justify-between text-green-700">
        <FontAwesomeIcon icon={icon} />
      </div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function Navbar({ user, setUser }) {
  const [open, setOpen] = useState(false);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <header className="bg-white/90 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="text-2xl font-extrabold text-green-800">
          MBOA<span className="text-orange-400">GREEN</span>
        </Link>

        <nav className="hidden items-center gap-6 text-gray-700 md:flex">
          <Link to="/" className="hover:text-green-800">Accueil</Link>
          <Link to="/marketplace" className="hover:text-green-800">Marketplace</Link>
          <Link to="/Dashboard" className="hover:text-green-800">Tableau de bord</Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-800 text-white">
                <FontAwesomeIcon icon={faUser} />
              </div>
              <span>{user.nom} {user.prenom}</span>
              <button onClick={logout} className="ml-2 rounded-full bg-red-500 px-3 py-1 text-white hover:bg-red-600">
                Déconnexion
              </button>
            </div>
          ) : (
            <>
              <Link to="/inscription" className="rounded-full bg-white px-4 py-2 text-green-700 shadow">S'inscrire</Link>
              <Link to="/connexion" className="rounded-full bg-green-700 px-4 py-2 text-white hover:bg-green-800">Se connecter</Link>
            </>
          )}
        </div>

        <button onClick={() => setOpen(!open)} className="rounded-md p-2 text-green-700 md:hidden">
          {open ? <FontAwesomeIcon icon={faXmark} className="h-6 w-6" /> : <FontAwesomeIcon icon={faBars} className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t bg-white px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-2 text-gray-700">
            <Link to="/" className="hover:text-green-800">Accueil</Link>
            <Link to="/marketplace" className="hover:text-green-800">Marketplace</Link>
            <Link to="/Dashboard" className="hover:text-green-800">Tableau de bord</Link>
          </nav>
          {user ? (
            <button onClick={logout} className="mt-4 rounded-full bg-red-500 px-4 py-2 text-white">
              Déconnexion
            </button>
          ) : (
            <div className="mt-4 flex gap-2">
              <Link to="/inscription" className="rounded-full bg-white px-4 py-2 text-green-700 shadow">S'inscrire</Link>
              <Link to="/connexion" className="rounded-full bg-green-700 px-4 py-2 text-white">Se connecter</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}