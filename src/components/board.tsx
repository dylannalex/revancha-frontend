import type { ReactNode } from 'react';

const ink = '#1d2b38';

const pieceColors: Record<string, string> = {
  red: '#d2432f',
  blue: '#2f6fc4',
  white: '#ffffff',
  orange: '#ee8a2c',
  green: '#3f9457',
  yellow: '#f2c53d',
  black: '#2b2f36',
};

const neutralColors = ['#8a6fc0', '#4aa3b5', '#d97aa0', '#a3c76d', '#c79a63', '#8593a5'];

export const pieceColor = (color: string) => pieceColors[color] ?? '#8593a5';

export const neutralColor = (index: number) =>
  neutralColors[index % neutralColors.length] as string;

export const neutralColorFor = (text: string) =>
  neutralColor([...text].reduce((total, character) => total + character.charCodeAt(0), 0));

const pawnPath =
  'M16 2a7 7 0 0 1 4.6 12.3c1 6 3.6 10.4 7.4 13.7v6H4v-6c3.8-3.3 6.4-7.7 7.4-13.7A7 7 0 0 1 16 2Z';

export const Pawn = ({ fill, className = 'size-8' }: { fill: string; className?: string }) => (
  <svg viewBox="0 0 32 36" className={className} aria-hidden="true">
    <path
      d={pawnPath}
      fill={fill}
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

const hexagon = (x: number, y: number, radius: number) =>
  [0, 1, 2, 3, 4, 5]
    .map((corner) => {
      const angle = (Math.PI / 3) * corner - Math.PI / 2;
      return `${(x + radius * Math.cos(angle)).toFixed(1)},${(y + radius * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

const hexRows = [
  ['#3f8056', '#f0bd4a', '#a3c76d', '#8593a5', '#c9533b', '#f0bd4a', '#3f8056', '#a3c76d'],
  ['#c9533b', '#8593a5', '#3f8056', '#f0bd4a', '#a3c76d', '#3f8056', '#8593a5', '#f0bd4a'],
  ['#a3c76d', '#f0bd4a', '#c9533b', '#3f8056', '#8593a5', '#a3c76d', '#f0bd4a', '#c9533b'],
];
const hexNumbers = [6, 9, 4, 11, 5, 8, 3, 10];

const HexBoard = () => (
  <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
    {hexRows.flatMap((row, rowIndex) =>
      row.map((fill, column) => {
        const x = column * 52 + (rowIndex % 2 ? 26 : 0);
        const y = rowIndex * 45 + 10;
        const hasNumber = (column + rowIndex) % 2 === 0;
        return (
          <g key={`${rowIndex}-${column}`}>
            <polygon points={hexagon(x, y, 30)} fill={fill} />
            {hasNumber && (
              <>
                <circle cx={x} cy={y} r="10" fill="#fff" strokeWidth="2" />
                <text
                  x={x}
                  y={y + 4.5}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  stroke="none"
                  fill={ink}
                >
                  {hexNumbers[(column + rowIndex * 3) % hexNumbers.length]}
                </text>
              </>
            )}
          </g>
        );
      }),
    )}
    <path d="M130 47V28l9-9 9 9v19Z" fill="#d2432f" />
    <path d="M234 47V20l8-8 8 8v11h12v16Z" fill="#2f6fc4" />
  </g>
);

const roadsByTile = ['M0 30h60', 'M30 0v60', 'M0 30q30 0 30 30', 'M30 0q0 30 30 30', 'M0 30h60M30 30v30'];
const townTiles = new Set([1, 6, 10, 12]);

const SquareBoard = () => (
  <g strokeLinejoin="round">
    {Array.from({ length: 14 }, (_, index) => {
      const x = (index % 7) * 60 - 20;
      const y = Math.floor(index / 7) * 60;
      return (
        <g key={index} transform={`translate(${x} ${y})`}>
          <path
            d="M0 0h60v60H0z"
            fill={index % 2 ? '#8fbb62' : '#a3c76d'}
            stroke={ink}
            strokeWidth="2.5"
          />
          {townTiles.has(index) ? (
            <>
              <path d="M0 0h60q-6 34-30 34T0 0Z" fill="#d9a066" stroke={ink} strokeWidth="2.5" />
              <path d="M14 20v-9l6-5 6 5v9ZM32 22v-12l7-5 7 5v12Z" fill="#c9533b" stroke={ink} strokeWidth="2" />
            </>
          ) : (
            <>
              <path d={roadsByTile[index % 5]} fill="none" stroke={ink} strokeWidth="11" />
              <path d={roadsByTile[index % 5]} fill="none" stroke="#fff3d6" strokeWidth="6.5" />
            </>
          )}
        </g>
      );
    })}
  </g>
);

const boards: Record<string, () => ReactNode> = { catan: HexBoard, carcassonne: SquareBoard };

export const BoardArt = ({ gameId, className = '' }: { gameId: string; className?: string }) => {
  const Board = boards[gameId] ?? HexBoard;
  return (
    <svg
      viewBox="0 0 360 100"
      preserveAspectRatio="xMidYMid slice"
      className={`block bg-lake ${className}`}
      aria-hidden="true"
    >
      <Board />
    </svg>
  );
};

type TrackPiece = { id: string; name: string; score: number; fill: string };

const trackColumns = 7;
const trackRows = 3;
const lastSpace = trackColumns * trackRows - 1;
const spaceSize = 48;
const spaceFills = ['#fff3d6', '#a3c76d', '#f0bd4a', '#fff3d6', '#8ccad6'];

const spacePosition = (space: number) => {
  const row = Math.floor(space / trackColumns);
  const offset = space % trackColumns;
  const column = row % 2 ? trackColumns - 1 - offset : offset;
  return { x: column * spaceSize, y: (trackRows - 1 - row) * spaceSize };
};

export const trackScale = (highest: number, target: number | null) => {
  const goal = Math.max(highest, target ?? 0, 1);
  return goal <= lastSpace ? 1 : Math.ceil(goal / lastSpace);
};

export const ScoreTrack = ({
  pieces,
  target,
  label,
}: {
  pieces: TrackPiece[];
  target: number | null;
  label: string;
}) => {
  const step = trackScale(Math.max(...pieces.map((piece) => piece.score)), target);
  const spaceOf = (score: number) => Math.min(lastSpace, Math.floor(score / step));
  return (
    <svg
      viewBox={`-6 -14 ${trackColumns * spaceSize + 12} ${trackRows * spaceSize + 22}`}
      className="block w-full"
      role="img"
      aria-label={`${label}. ${pieces.map((piece) => `${piece.name}: ${piece.score}`).join(', ')}`}
    >
      {Array.from({ length: lastSpace + 1 }, (_, space) => {
        const { x, y } = spacePosition(space);
        const isTarget = target !== null && space === spaceOf(target);
        return (
          <g key={space}>
            <rect
              x={x + 1.5}
              y={y + 1.5}
              width={spaceSize - 3}
              height={spaceSize - 3}
              rx="7"
              fill={isTarget ? '#c9533b' : spaceFills[space % spaceFills.length]}
              stroke={ink}
              strokeWidth="2.5"
            />
            <text
              x={x + 8}
              y={y + 16}
              fontSize="10"
              fontWeight="800"
              fill={isTarget ? '#fff' : ink}
            >
              {space * step}
            </text>
          </g>
        );
      })}
      {pieces.map((piece, index) => {
        const space = spaceOf(piece.score);
        const { x, y } = spacePosition(space);
        const companions = pieces.filter((other) => spaceOf(other.score) === space);
        const order = companions.indexOf(piece);
        const shift = (order - (companions.length - 1) / 2) * (companions.length > 3 ? 8 : 12);
        return (
          <g key={piece.id} transform={`translate(${x + 10 + shift} ${y + 7 - (index % 2) * 2})`}>
            <path
              transform="scale(.95)"
              d={pawnPath}
              fill={piece.fill}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
};
