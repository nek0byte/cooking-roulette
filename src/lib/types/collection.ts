export interface CollectionRecipeSummary {
  id: string;
  title: string;
  imageUrl: string | null;
  prepTimeMin: number | null;
  cookTimeMin: number | null;
  difficulty: string | null;
  addedAt: Date;
}

export interface CollectionSummary {
  id: string;
  name: string;
  createdAt: Date;
  recipes: CollectionRecipeSummary[];
}

export interface CreateCollectionInput {
  name: string;
}

export interface DeleteCollectionInput {
  collectionId: string;
}

export interface CollectionRecipeInput {
  collectionId: string;
  recipeId: string;
}

export interface ConvertCollectionToPoolInput {
  collectionId: string;
  poolName?: string;
}
