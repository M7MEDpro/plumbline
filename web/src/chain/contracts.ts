// Written by contracts/scripts/export.mjs. Run `npm run build` in contracts/ to refresh it.

export const plumTokenAbi = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "treasury",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "supply",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "allowance",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "needed",
        "type": "uint256"
      }
    ],
    "name": "ERC20InsufficientAllowance",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "sender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "balance",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "needed",
        "type": "uint256"
      }
    ],
    "name": "ERC20InsufficientBalance",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "approver",
        "type": "address"
      }
    ],
    "name": "ERC20InvalidApprover",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "receiver",
        "type": "address"
      }
    ],
    "name": "ERC20InvalidReceiver",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "sender",
        "type": "address"
      }
    ],
    "name": "ERC20InvalidSender",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      }
    ],
    "name": "ERC20InvalidSpender",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "availableAt",
        "type": "uint256"
      }
    ],
    "name": "FaucetNotReady",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "Approval",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "from",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "Transfer",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "FAUCET_AMOUNT",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "FAUCET_WAIT",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      }
    ],
    "name": "allowance",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "spender",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "approve",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "balanceOf",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "decimals",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "faucet",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "name",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "nextFaucetAt",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "symbol",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalSupply",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "transfer",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "from",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "value",
        "type": "uint256"
      }
    ],
    "name": "transferFrom",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export const plumTokenBytecode =
  "0x608060405234801561000f575f5ffd5b50604051610bbe380380610bbe83398101604081905261002e91610201565b60405180604001604052806004815260200163506c756d60e01b81525060405180604001604052806004815260200163504c554d60e01b815250816003908161007791906102d0565b50600461008482826102d0565b505050610097828261009e60201b60201c565b50506103af565b6001600160a01b0382166100cc5760405163ec442f0560e01b81525f60048201526024015b60405180910390fd5b6100d75f83836100db565b5050565b6001600160a01b038316610105578060025f8282546100fa919061038a565b909155506101759050565b6001600160a01b0383165f90815260208190526040902054818110156101575760405163391434e360e21b81526001600160a01b038516600482015260248101829052604481018390526064016100c3565b6001600160a01b0384165f9081526020819052604090209082900390555b6001600160a01b038216610191576002805482900390556101af565b6001600160a01b0382165f9081526020819052604090208054820190555b816001600160a01b0316836001600160a01b03167fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef836040516101f491815260200190565b60405180910390a3505050565b5f5f60408385031215610212575f5ffd5b82516001600160a01b0381168114610228575f5ffd5b6020939093015192949293505050565b634e487b7160e01b5f52604160045260245ffd5b600181811c9082168061026057607f821691505b60208210810361027e57634e487b7160e01b5f52602260045260245ffd5b50919050565b601f8211156102cb57805f5260205f20601f840160051c810160208510156102a95750805b601f840160051c820191505b818110156102c8575f81556001016102b5565b50505b505050565b81516001600160401b038111156102e9576102e9610238565b6102fd816102f7845461024c565b84610284565b6020601f82116001811461032f575f83156103185750848201515b5f19600385901b1c1916600184901b1784556102c8565b5f84815260208120601f198516915b8281101561035e578785015182556020948501946001909201910161033e565b508482101561037b57868401515f19600387901b60f8161c191681555b50505050600190811b01905550565b808201808211156103a957634e487b7160e01b5f52601160045260245ffd5b92915050565b610802806103bc5f395ff3fe608060405234801561000f575f5ffd5b50600436106100cb575f3560e01c806370a082311161008857806395d89b411161006357806395d89b41146101a5578063a9059cbb146101ad578063dd62ed3e146101c0578063de5f72fd146101f8575f5ffd5b806370a0823114610163578063766976401461018b578063796e006f1461019b575f5ffd5b806306fdde03146100cf578063095ea7b3146100ed57806318160ddd1461011057806323b872dd14610122578063313ce567146101355780635dff212114610144575b5f5ffd5b6100d7610202565b6040516100e49190610672565b60405180910390f35b6101006100fb3660046106c2565b610292565b60405190151581526020016100e4565b6002545b6040519081526020016100e4565b6101006101303660046106ea565b6102ab565b604051601281526020016100e4565b610114610152366004610724565b60056020525f908152604090205481565b610114610171366004610724565b6001600160a01b03165f9081526020819052604090205490565b610114683635c9adc5dea0000081565b6101146201518081565b6100d76102ce565b6101006101bb3660046106c2565b6102dd565b6101146101ce366004610744565b6001600160a01b039182165f90815260016020908152604080832093909416825291909152205490565b6102006102ea565b005b60606003805461021190610775565b80601f016020809104026020016040519081016040528092919081815260200182805461023d90610775565b80156102885780601f1061025f57610100808354040283529160200191610288565b820191905f5260205f20905b81548152906001019060200180831161026b57829003601f168201915b5050505050905090565b5f3361029f818585610357565b60019150505b92915050565b5f336102b8858285610369565b6102c38585856103e5565b506001949350505050565b60606004805461021190610775565b5f3361029f8185856103e5565b335f908152600560205260409020544281111561032257604051634f260c7f60e11b8152600481018290526024015b60405180910390fd5b61032f62015180426107ad565b335f8181526005602052604090209190915561035490683635c9adc5dea00000610442565b50565b610364838383600161047a565b505050565b6001600160a01b038381165f908152600160209081526040808320938616835292905220545f198110156103df57818110156103d157604051637dc7a0d960e11b81526001600160a01b03841660048201526024810182905260448101839052606401610319565b6103df84848484035f61047a565b50505050565b6001600160a01b03831661040e57604051634b637e8f60e11b81525f6004820152602401610319565b6001600160a01b0382166104375760405163ec442f0560e01b81525f6004820152602401610319565b61036483838361054c565b6001600160a01b03821661046b5760405163ec442f0560e01b81525f6004820152602401610319565b6104765f838361054c565b5050565b6001600160a01b0384166104a35760405163e602df0560e01b81525f6004820152602401610319565b6001600160a01b0383166104cc57604051634a1406b160e11b81525f6004820152602401610319565b6001600160a01b038085165f90815260016020908152604080832093871683529290522082905580156103df57826001600160a01b0316846001600160a01b03167f8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b9258460405161053e91815260200190565b60405180910390a350505050565b6001600160a01b038316610576578060025f82825461056b91906107ad565b909155506105e69050565b6001600160a01b0383165f90815260208190526040902054818110156105c85760405163391434e360e21b81526001600160a01b03851660048201526024810182905260448101839052606401610319565b6001600160a01b0384165f9081526020819052604090209082900390555b6001600160a01b03821661060257600280548290039055610620565b6001600160a01b0382165f9081526020819052604090208054820190555b816001600160a01b0316836001600160a01b03167fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef8360405161066591815260200190565b60405180910390a3505050565b602081525f82518060208401528060208501604085015e5f604082850101526040601f19601f83011684010191505092915050565b80356001600160a01b03811681146106bd575f5ffd5b919050565b5f5f604083850312156106d3575f5ffd5b6106dc836106a7565b946020939093013593505050565b5f5f5f606084860312156106fc575f5ffd5b610705846106a7565b9250610713602085016106a7565b929592945050506040919091013590565b5f60208284031215610734575f5ffd5b61073d826106a7565b9392505050565b5f5f60408385031215610755575f5ffd5b61075e836106a7565b915061076c602084016106a7565b90509250929050565b600181811c9082168061078957607f821691505b6020821081036107a757634e487b7160e01b5f52602260045260245ffd5b50919050565b808201808211156102a557634e487b7160e01b5f52601160045260245ffdfea2646970667358221220574db918d16792e4d668f79e8216a4ac2c9ce1b930a3b4952d51e8cd075a85cc64736f6c634300081c0033" as const;

export const stakingPoolAbi = [
  {
    "inputs": [
      {
        "internalType": "contract IERC20",
        "name": "stakingToken_",
        "type": "address"
      },
      {
        "internalType": "contract IERC20",
        "name": "rewardToken_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "owner_",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "staked",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "requested",
        "type": "uint256"
      }
    ],
    "name": "InsufficientStake",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidDuration",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NothingToClaim",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      }
    ],
    "name": "OwnableInvalidOwner",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "OwnableUnauthorizedAccount",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "current",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "proposed",
        "type": "uint256"
      }
    ],
    "name": "RateWouldDrop",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReentrancyGuardReentrantCall",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "SafeERC20FailedOperation",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroAddress",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroAmount",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Claimed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "duration",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "rewardRate",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "periodFinish",
        "type": "uint256"
      }
    ],
    "name": "Funded",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferStarted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Staked",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Unstaked",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "MAX_DURATION",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "MIN_DURATION",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "PRECISION",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "acceptOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "balanceOf",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "claim",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "earned",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "duration",
        "type": "uint256"
      }
    ],
    "name": "fund",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "idleRewards",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "lastTimeRewardApplicable",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "lastUpdate",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pendingOwner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "periodFinish",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rewardPerToken",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "rewardPerTokenPaid",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rewardPerTokenStored",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rewardRate",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rewardToken",
    "outputs": [
      {
        "internalType": "contract IERC20",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "rewards",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "stake",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "stakingToken",
    "outputs": [
      {
        "internalType": "contract IERC20",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalStaked",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "unstake",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export const stakingPoolBytecode =
  "0x60c060405234801561000f575f5ffd5b506040516110c43803806110c483398101604081905261002e9161015c565b806001600160a01b03811661005c57604051631e4fbdf760e01b81525f600482015260240160405180910390fd5b610065816100dd565b5060017f9b779b17422d0df92223018b32b4d1fa46e071723d6817e2486d003becc55f00556001600160a01b03831615806100a757506001600160a01b038216155b156100c55760405163d92e233d60e01b815260040160405180910390fd5b506001600160a01b039182166080521660a0526101a6565b600180546001600160a01b03191690556100f6816100f9565b50565b5f80546001600160a01b038381166001600160a01b0319831681178455604051919092169283917f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09190a35050565b6001600160a01b03811681146100f6575f5ffd5b5f5f5f6060848603121561016e575f5ffd5b835161017981610148565b602085015190935061018a81610148565b604085015190925061019b81610148565b809150509250925092565b60805160a051610ee16101e35f395f8181610349015281816105bb01526106be01525f8181610237015281816104df015261086a0152610ee15ff3fe608060405234801561000f575f5ffd5b5060043610610186575f3560e01c80638da5cb5b116100d9578063c046371111610093578063e30c39781161006e578063e30c397814610317578063ebe2b12b14610328578063f2fde38b14610331578063f7c618c114610344575f5ffd5b8063c0463711146102fd578063cd3daf9d14610306578063df136d651461030e575f5ffd5b80638da5cb5b1461029c578063a65e2cfd146102ac578063a694fc3a146102bf578063aaf5eb68146102d2578063b1724b46146102e8578063b6a6d177146102f3575f5ffd5b8063715018a6116101445780637b0a47ee1161011f5780637b0a47ee1461027957806380faa57d14610282578063817b1cd21461028a57806383ce6c6914610293575f5ffd5b8063715018a61461022a57806372f702f31461023257806379ba509714610271575f5ffd5b80628cc2621461018a5780630700037d146101b05780632e17de78146101cf5780634e71d92d146101e4578063653a8da1146101ec57806370a082311461020b575b5f5ffd5b61019d610198366004610da0565b61036b565b6040519081526020015b60405180910390f35b61019d6101be366004610da0565b600a6020525f908152604090205481565b6101e26101dd366004610dcd565b6103fa565b005b61019d610520565b61019d6101fa366004610da0565b60096020525f908152604090205481565b61019d610219366004610da0565b60036020525f908152604090205481565b6101e26105fb565b6102597f000000000000000000000000000000000000000000000000000000000000000081565b6040516001600160a01b0390911681526020016101a7565b6101e261060e565b61019d60045481565b61019d61064f565b61019d60025481565b61019d60085481565b5f546001600160a01b0316610259565b6101e26102ba366004610de4565b610667565b6101e26102cd366004610dcd565b610833565b61019d6ec097ce7bc90715b34b9f100000000081565b61019d6303c2670081565b61019d6201518081565b61019d60065481565b61019d610916565b61019d60075481565b6001546001600160a01b0316610259565b61019d60055481565b6101e261033f366004610da0565b610963565b6102597f000000000000000000000000000000000000000000000000000000000000000081565b6001600160a01b0381165f908152600960205260408120546ec097ce7bc90715b34b9f10000000009061039c610916565b6103a69190610e18565b6001600160a01b0384165f908152600360205260409020546103c89190610e2b565b6103d29190610e42565b6001600160a01b0383165f908152600a60205260409020546103f49190610e61565b92915050565b6104026109d3565b805f0361042257604051631f2a200560e01b815260040160405180910390fd5b335f9081526003602052604090205480821115610461576040516322df051360e11b815260048101829052602481018390526044015b60405180910390fd5b61046a336109ee565b6104748282610e18565b335f9081526003602052604081209190915560028054849290610498908490610e18565b909155505060405182815233907f0f5bb82176feb1b5e747e28471aa92156a04d9f3ab9f45f28e2d704232b93f759060200160405180910390a26105066001600160a01b037f0000000000000000000000000000000000000000000000000000000000000000163384610a8e565b5061051d60015f516020610e8c5f395f51905f5255565b50565b5f6105296109d3565b610532336109ee565b50335f908152600a602052604081205490819003610563576040516312d37ee560e31b815260040160405180910390fd5b335f818152600a602052604080822091909155517fd8138f8a3f377c5259ca548e70e4c2de94f129f5a11036a15b69513cba2b426a906105a69084815260200190565b60405180910390a26105e26001600160a01b037f0000000000000000000000000000000000000000000000000000000000000000163383610a8e565b6105f860015f516020610e8c5f395f51905f5255565b90565b610603610ac8565b61060c5f610af4565b565b60015433906001600160a01b031681146106465760405163118cdaa760e01b81526001600160a01b0382166004820152602401610458565b61051d81610af4565b5f6005544210610660575060055490565b425b905090565b61066f610ac8565b6106776109d3565b6201518081108061068b57506303c2670081115b156106a957604051637616640160e01b815260040160405180910390fd5b6106b25f6109ee565b5f82156106e8576106e37f000000000000000000000000000000000000000000000000000000000000000084610b0d565b6106ea565b5f5b90505f6008546ec097ce7bc90715b34b9f10000000008361070b9190610e2b565b6107159190610e61565b6005549091504210801561074b57600454426005546107349190610e18565b61073e9190610e2b565b6107489083610e61565b91505b815f0361076b57604051631f2a200560e01b815260040160405180910390fd5b5f6107768584610e42565b9050818015610786575060045481105b156107af576004805460405163333052a960e21b81529182015260248101829052604401610458565b5f60085560048190554260068190556107c9908690610e61565b600581905560408051868152602081018890528082018490526060810192909252517fff71ecefedcafd0a6f3915e7cd260e07f81b9afdbe49b5b8f23bc602b9a194239181900360800190a15050505061082f60015f516020610e8c5f395f51905f5255565b5050565b61083b6109d3565b805f0361085b57604051631f2a200560e01b815260040160405180910390fd5b610864336109ee565b5f61088f7f000000000000000000000000000000000000000000000000000000000000000083610b0d565b90508060025f8282546108a29190610e61565b9091555050335f90815260036020526040812080548392906108c5908490610e61565b909155505060405181815233907f9e71bc8eea02a63969f509818f2dafb9254532904319f9dbda79b67bd34a5f3d9060200160405180910390a25061051d60015f516020610e8c5f395f51905f5255565b5f6002545f03610927575060075490565b60025460045460065461093861064f565b6109429190610e18565b61094c9190610e2b565b6109569190610e42565b6007546106629190610e61565b61096b610ac8565b600180546001600160a01b0383166001600160a01b0319909116811790915561099b5f546001600160a01b031690565b6001600160a01b03167f38d16b8cac22d99fc7c124b9cd0de2d3fa1faef420bfe791d8c362d765e2270060405160405180910390a350565b6109db610c08565b60025f516020610e8c5f395f51905f5255565b5f6109f761064f565b90506002545f03610a3757600454600654610a129083610e18565b610a1c9190610e2b565b60085f828254610a2c9190610e61565b90915550610a439050565b610a3f610916565b6007555b60068190556001600160a01b0382161561082f57610a608261036b565b6001600160a01b0383165f908152600a60209081526040808320939093556007546009909152919020555050565b610a9b8383836001610c3f565b610ac357604051635274afe760e01b81526001600160a01b0384166004820152602401610458565b505050565b5f546001600160a01b0316331461060c5760405163118cdaa760e01b8152336004820152602401610458565b600180546001600160a01b031916905561051d81610ca1565b6040516370a0823160e01b81523060048201525f9081906001600160a01b038516906370a0823190602401602060405180830381865afa158015610b53573d5f5f3e3d5ffd5b505050506040513d601f19601f82011682018060405250810190610b779190610e74565b9050610b8e6001600160a01b038516333086610cf0565b6040516370a0823160e01b815230600482015281906001600160a01b038616906370a0823190602401602060405180830381865afa158015610bd2573d5f5f3e3d5ffd5b505050506040513d601f19601f82011682018060405250810190610bf69190610e74565b610c009190610e18565b949350505050565b610c215f60025f516020610e8c5f395f51905f52610d2c565b1561060c57604051633ee5aeb560e01b815260040160405180910390fd5b60405163a9059cbb60e01b5f8181526001600160a01b038616600452602485905291602083604481808b5af1925060015f51148316610c95578383151615610c89573d5f823e3d81fd5b5f873b113d1516831692505b60405250949350505050565b5f80546001600160a01b038381166001600160a01b0319831681178455604051919092169283917f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09190a35050565b610cfe848484846001610d33565b610d2657604051635274afe760e01b81526001600160a01b0385166004820152602401610458565b50505050565b5414919050565b6040516323b872dd60e01b5f8181526001600160a01b038781166004528616602452604485905291602083606481808c5af1925060015f51148316610d8f578383151615610d83573d5f823e3d81fd5b5f883b113d1516831692505b604052505f60605295945050505050565b5f60208284031215610db0575f5ffd5b81356001600160a01b0381168114610dc6575f5ffd5b9392505050565b5f60208284031215610ddd575f5ffd5b5035919050565b5f5f60408385031215610df5575f5ffd5b50508035926020909101359150565b634e487b7160e01b5f52601160045260245ffd5b818103818111156103f4576103f4610e04565b80820281158282048414176103f4576103f4610e04565b5f82610e5c57634e487b7160e01b5f52601260045260245ffd5b500490565b808201808211156103f4576103f4610e04565b5f60208284031215610e84575f5ffd5b505191905056fe9b779b17422d0df92223018b32b4d1fa46e071723d6817e2486d003becc55f00a26469706673582212208751a0f9956349eed4338d0cb1440964e4eba9b4b92d093d950707d0813a534f64736f6c634300081c0033" as const;
