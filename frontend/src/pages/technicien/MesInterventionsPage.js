// ============================================================
// PAGE MES INTERVENTIONS (TECHNICIEN)
// ============================================================
import React, { useEffect, useMemo, useState } from 'react';
import { monitoringAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const statuts = ['Planifiee', 'En cours', 'Terminee', 'Reportee'];

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('fr-FR');
};

const extraireDetails = (description = '') => {
  return description.split('|').reduce((acc, item) => {
    const [cle, ...reste] = item.trim().split(':');
    if (cle && reste.length) acc[cle.trim().toLowerCase()] = reste.join(':').trim();
    return acc;
  }, {});
};

const MesInterventionsPage = () => {
  const { user } = useAuth();
  const [interventions, setInterventions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('Tous');
  const [searchTerm, setSearchTerm] = useState('');

  const nomTechnicien = `${user?.prenom || ''} ${user?.nom || ''}`.trim().toLowerCase();

  const chargerInterventions = async () => {
    try {
      setLoading(true);
      setErreur('');
      const response = await monitoringAPI.getInterventions();
      setInterventions(response.data || []);
    } catch (err) {
      setErreur(err.response?.data?.message || 'Erreur lors du chargement des interventions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    chargerInterventions();
  }, []);

  const interventionsPreventives = useMemo(() => {
    return interventions
      .filter((intervention) => intervention.type_intervention === 'Preventive')
      .filter((intervention) => {
        const statutOk = filtreStatut === 'Tous' || intervention.statut === filtreStatut;
        const texte = `${intervention.description || ''} ${intervention.technicien || ''}`.toLowerCase();
        return statutOk && texte.includes(searchTerm.toLowerCase());
      });
  }, [interventions, filtreStatut, searchTerm]);

  const stats = useMemo(() => {
    return {
      total: interventionsPreventives.length,
      aFaire: interventionsPreventives.filter((item) => item.statut === 'Planifiee').length,
      enCours: interventionsPreventives.filter((item) => item.statut === 'En cours').length,
      terminees: interventionsPreventives.filter((item) => item.statut === 'Terminee').length,
    };
  }, [interventionsPreventives]);

  const changerStatut = async (intervention, statut) => {
    try {
      setErreur('');
      setMessage('');
      await monitoringAPI.updateIntervention(intervention.id, {
        date_intervention: intervention.date_intervention,
        type_intervention: intervention.type_intervention,
        description: intervention.description,
        technicien: intervention.technicien,
        statut,
        cout: intervention.cout || 0,
      });
      setMessage('Statut de l intervention mis a jour.');
      await chargerInterventions();
    } catch (err) {
      setErreur(err.response?.data?.message || 'Erreur lors de la mise a jour du statut.');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Mes interventions preventives</h1>
          <p className="text-sm text-gray-600 mt-1">
            Consultez les interventions planifiees par le responsable.
          </p>
        </div>
        <button
          onClick={chargerInterventions}
          className="px-4 py-2 bg-blue-900 text-white rounded-lg hover:bg-blue-800 text-sm font-medium"
        >
          Actualiser
        </button>
      </div>

      {(erreur || message) && (
        <div className={`p-3 rounded-lg border text-sm ${erreur ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700'}`}>
          {erreur || message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-sm text-gray-500">A faire</p>
          <p className="text-2xl font-bold text-indigo-700">{stats.aFaire}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-sm text-gray-500">En cours</p>
          <p className="text-2xl font-bold text-amber-700">{stats.enCours}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-sm text-gray-500">Terminees</p>
          <p className="text-2xl font-bold text-green-700">{stats.terminees}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Planning recu</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher equipement, technicien..."
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <select
              value={filtreStatut}
              onChange={(e) => setFiltreStatut(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option>Tous</option>
              {statuts.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Chargement...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Equipement</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Taches</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Planification</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {interventionsPreventives.map((intervention) => {
                  const details = extraireDetails(intervention.description);
                  const assignee = nomTechnicien && intervention.technicien?.toLowerCase().includes(nomTechnicien);

                  return (
                    <tr key={intervention.id} className={`hover:bg-gray-50 align-top ${assignee ? 'bg-blue-50/50' : ''}`}>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatDate(intervention.date_intervention)}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-900">
                        <div className="font-medium">{details.equipement || '-'}</div>
                        <div className="text-xs text-gray-500 mt-1">Technicien: {intervention.technicien || '-'}</div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700 max-w-lg">
                        {details.taches || intervention.description || '-'}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                        <div>Heure: {details.heure || '-'}</div>
                        <div>Periodicite: {details.periodicite || '-'}</div>
                        <div>Priorite: {details.priorite || '-'}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <select
                          value={intervention.statut || 'Planifiee'}
                          onChange={(e) => changerStatut(intervention, e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          {statuts.map((item) => <option key={item}>{item}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {interventionsPreventives.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                Aucune intervention preventive planifiee.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MesInterventionsPage;
