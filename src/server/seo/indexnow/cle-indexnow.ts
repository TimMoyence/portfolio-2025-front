import type { Request, Response } from 'express';

const CLE_INDEXNOW = 'c64276714c15e4989fdcc24675e230f9';

export const CHEMIN_DE_LA_CLE_INDEXNOW = `/${CLE_INDEXNOW}.txt`;

export const servirLaCleIndexNow = (_req: Request, res: Response): void => {
  res.type('text/plain').send(CLE_INDEXNOW);
};
