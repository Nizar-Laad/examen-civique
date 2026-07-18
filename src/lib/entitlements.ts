/**
 * Point unique de branchement du paywall.
 *
 * Aujourd'hui : tout est débloqué (phase de validation du produit).
 * Demain : brancher ici la vérification d'achat (Stripe / clé de licence) —
 * aucun autre fichier ne devra changer.
 *
 * Fonctionnalités qui passeront premium :
 *  - explications bilingues (ar / en)
 *  - journal d'erreurs + drill « mes erreurs »
 *  - examens blancs illimités (le gratuit en gardera un nombre limité)
 */
export function isPremium(): boolean {
  return true;
}

export const PREMIUM_LABEL = 'Premium';
