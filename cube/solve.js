// Initialize the solver
const cube = new Cube();
Cube.initSolver();

document.getElementById("solveButton").onclick = (() => {
    if (currentMoves.length > 0) {
        solveCube(currentMoves);
    } else {
        console.error("No moves to solve.");
    }
});

function convertMovesToNotation(moves) {
    let notation = '';

    moves.forEach(move => {
        let moveSymbol = '';

        // Determine the notation based on move properties
        if (move.x === 0 && move.y === 0 && move.z === 1) {
            moveSymbol = 'F';
        } else if (move.x === 0 && move.y === 0 && move.z === -1) {
            moveSymbol = 'B';
        } else if (move.x === 0 && move.y === -1 && move.z === 0) {
            moveSymbol = 'U';
        } else if (move.x === 0 && move.y === 1 && move.z === 0) {
            moveSymbol = 'D';
        } else if (move.x === -1 && move.y === 0 && move.z === 0) {
            moveSymbol = 'L';
        } else if (move.x === 1 && move.y === 0 && move.z === 0) {
            moveSymbol = 'R';
        }

        // Append prime notation if direction is -1
        if (move.dir === -1) {
            moveSymbol += "'";
        }

        // Append the move symbol to the notation string
        notation += moveSymbol + ' ';
    });

    // Trim the trailing space and return the notation
    return notation.trim();
}

function convertNotationToMoves(notation) {
    const moves = [];
    const parts = notation.split(' ');

    parts.forEach(part => {
        let dir = 1; // Default direction is 1 (normal move)
        let x = 0, y = 0, z = 0;

        if (part.endsWith("'")) {
            dir = -1; // Prime move (inverse)
            part = part.slice(0, -1); // Remove the apostrophe
        }

        // Handle double moves (U2, D2, etc.)
        if (part.endsWith("2")) {
            dir = 2; // Set direction for double move
            part = part.slice(0, -1); // Remove the '2'
            // Add two single moves instead
            switch (part) {
                case 'U': y = -1; break;
                case 'D': y = 1; break;
                case 'R': x = 1; break;
                case 'L': x = -1; break;
                case 'F': z = 1; break;
                case 'B': z = -1; break;
            }
            moves.push(new Move(x, y, z, dir)); // Add the first single move
            moves.push(new Move(x, y, z, dir)); // Add the second single move
            return; // Skip the rest of the loop for this part
        }

        // Handle normal moves
        switch (part) {
            case 'U': y = -1; break;
            case 'D': y = 1; break;
            case 'R': x = 1; break;
            case 'L': x = -1; break;
            case 'F': z = 1; break;
            case 'B': z = -1; break;
        }

        moves.push(new Move(x, y, z, dir));
    });

    return moves;
}

function solveCube(moves) {
    // Check if moves is an array
    if (!Array.isArray(moves)) {
        console.error("Expected moves to be an array.");
        return;
    }

    // Convert the move objects to notation
    const n_moves = convertMovesToNotation(moves);

    // Apply the moves in the scramble
    cube.move(n_moves);

    // Solve the cube
    const solutionNotation = cube.solve();

    // Convert the solution notation back to move objects
    const solutionMoves = convertNotationToMoves(solutionNotation);

    // Set the sequence to the solution moves and start execution
    this.sequence = solutionMoves;
    this.counter = 0;
    this.currentMove = this.sequence[this.counter];
    this.currentMove.start();
}