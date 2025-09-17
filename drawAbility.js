const abilities = [
    {
        name:"attack",
        priority:1
    },
    {
        name:"critical rate",
        priority:2
    },
    {
        name:"critical damage",
        priority:3
    },
    {
        name:"speed",
        priority:1
    },
    {
        name:"concentrate",
        priority:5
    },
    {
        name:"ammo",
        priority:3
    },
    {
        name:"defense",
        priority:5
    },
    {
        name:"special",
        priority:2
    },
    {
        name:"hit chance",
        priority:5
    }
]
const drawSlots = [
    {        
        prob:1,
        lock:false,
        ability:null
    },
    {
        prob:1/2,
        lock:false,
        ability:null
    },
    {
        prob:1/3,
        lock:false,
        ability:null
    }
]

const adjustProbs = (arr)=>arr.map(x=>({...x, prob:1/arr.length}))
const updateAbilityAfterDraw = (slots)=>{
    const targets = slots.filter(x=>x.lock).map(x=>x.ability)
    if(targets.length === 0) return adjustProbs(abilities)

    const inPlaceAbilityProbs = structuredClone(abilities)
    targets.forEach(x=>{
        const abIndex = inPlaceAbilityProbs.findIndex(y=>y.name === x.name)
        inPlaceAbilityProbs.splice(abIndex, 1)
    })
   
    return adjustProbs(inPlaceAbilityProbs)   
}

const giveLocks = (lockStates)=>(slots)=>{
    const newSlots = slots.map((x,i)=>{
        const isLocked = lockStates[i]
        x.lock = isLocked
        return x
    })
    return newSlots
}
const giveCheckLock = (slotPosition)=>giveLockStates(
    (slots)=>{
        const abs = slots.map(x=>x.ability)
        const ok1 = abs[slotPosition]?.priority <= TARGET_PRORITY
        const ok2 = abs[slotPosition]?.name === 'attack' || abs[slotPosition]?.name === 'critical rate'
            || (abs.some(x=>x?.name === 'attack') && abs.some(x=>x?.name === 'critical rate'))
        return ok2 && ok1
    },
    (states)=>{
        const newStates = structuredClone(states)
        newStates[slotPosition] = true
        return newStates
    }
)
const giveDraw = (abilitiyProbs)=>{

    const getCumulativeWeight = (arr)=>arr.reduce((cum,cur,i)=>{
        if(i === 0) return [cur.prob]    
        const accum = cum[i-1] + cur.prob
        cum.push(accum)    
        return cum
    },[])

    const cumulativeWeights = getCumulativeWeight(abilitiyProbs)
    
    const random = Math.random() * cumulativeWeights.at(-1)
    const cumIndex = cumulativeWeights.findIndex(x=>x > random)
    return {index:cumIndex, abilities:abilitiyProbs[cumIndex]}    

}
const giveDrawAbilities = (abilitiyProbs)=>(slots)=>{

    const canGotAbility = (slot)=>{        
        const random = Math.random()
        return slot.prob > random
    }       

    const inPlaceAbilityProbs = structuredClone(abilitiyProbs)
    const newSlots = slots.map(x=>{
        if(x.lock) return x
        if(!canGotAbility(x)) {
            x.ability = null
            return x
        }

        const {index:drawnIndex, abilities:newAbility} = giveDraw(inPlaceAbilityProbs) 
        inPlaceAbilityProbs.splice(drawnIndex, 1)
        inPlaceAbilityProbs.forEach(x=>{ x.prob = 1/inPlaceAbilityProbs.length })
        x.ability = newAbility
        return x
    })
    return newSlots
}
const giveLockStates = (check, lockCallback)=>(slots)=>(oldLockStates)=>{
    if(check(slots)) return lockCallback(oldLockStates)
    return oldLockStates
}

const giveLockCostUsed = (oldLockStates)=>(newLockStates)=>{
    let diffCount = 0
    for(let i=0;i<newLockStates.length;i++){
        if(newLockStates[i] !== oldLockStates[i]){
            ++diffCount
        }
    }
    return diffCount
}
const drawCostUsed = (slots)=>slots.filter(x=>x.lock).length + 1 //1 is base cost, increase 1 cost per lock

const lockStates = [false, false, false]
const abilitiyProbs = adjustProbs(abilities)
const TARGET_PRORITY = 3

const onceAllFulfilled = (slots)=>{
    const abilities = slots.map(x => x.ability).filter(Boolean)
    if (abilities.length < 3) return false
    
    const hasAttack = abilities.some(a => a.name === "attack")
    const hasCriticalRate = abilities.some(a => a.name === "critical rate")
    const allPriorityValid = abilities.every(a => a.priority <= TARGET_PRORITY)
    
    return hasAttack && hasCriticalRate && allPriorityValid
}

const noLockRun = (slots)=>{

    let usedCost = 0
    let xSlots = structuredClone(slots)     

    while(!onceAllFulfilled(xSlots)){

        const applyDrawAbility = giveDrawAbilities(abilitiyProbs)
        xSlots = applyDrawAbility(xSlots)
        usedCost += drawCostUsed(xSlots)
        
        if(usedCost > 9999) {
            usedCost = NaN
            break
        }
    }
    

    return usedCost
}
const hardestFirstLockRun = (slots)=>{

    let usedCost = 0
    let xSlots = structuredClone(slots) 
    let xAbilitiyProbs = structuredClone(abilitiyProbs)
    let xLockStates = structuredClone(lockStates)

    const checkLock3 = giveCheckLock(2)
    const checkLock2 = giveLockStates(
        (slots)=>{
           if(!slots[2].lock) return false

            const abs = slots.map(x=>x.ability)
            const ok1 = abs[1]?.priority <= TARGET_PRORITY
            const ok2 = abs[1]?.name === 'attack' || abs[1]?.name === 'critical rate'             
                || (abs.some(x=>x?.name === 'attack') && abs.some(x=>x?.name === 'critical rate'))
            return ok2 && ok1
           
        },
        (states)=>{
            const newStates = structuredClone(states)
            newStates[1] = true
            return newStates
        }
    )    

    while(!onceAllFulfilled(xSlots)){

        const lockCostUsed = giveLockCostUsed(xLockStates)
        const slotedCheckLock3 = checkLock3(xSlots)
        const slotedCheckLock2 = checkLock2(xSlots)
        xLockStates = slotedCheckLock2(slotedCheckLock3(xLockStates))
        usedCost += lockCostUsed(xLockStates)

        const applyLock = giveLocks(xLockStates)        
        xSlots = applyLock(xSlots)
        xAbilitiyProbs = updateAbilityAfterDraw(xSlots)
        const applyDrawAbility = giveDrawAbilities(xAbilitiyProbs)        
        xSlots = applyDrawAbility(xSlots)
        usedCost += drawCostUsed(xSlots)   
   
        // console.log(xSlots)    
        // console.log('usedCost', usedCost)
        if(usedCost > 9999) {
            usedCost = NaN
            break
        }
    }
    //console.log(xSlots) 
    return usedCost
}
const greedyLockRun = (slots)=>{

    let usedCost = 0
    let xSlots = structuredClone(slots) 
    let xAbilitiyProbs = structuredClone(abilitiyProbs)
    let xLockStates = structuredClone(lockStates)


    const checkLock3 = giveCheckLock(2)
    const checkLock2 = giveCheckLock(1)
    const checkLock1 = giveCheckLock(0)

    while(!onceAllFulfilled(xSlots)){
        
        const lockCostUsed = giveLockCostUsed(xLockStates)
        const slotedCheckLock3 = checkLock3(xSlots)
        const slotedCheckLock2 = checkLock2(xSlots)
        const slotedCheckLock1 = checkLock1(xSlots)        
        xLockStates = slotedCheckLock1(slotedCheckLock2(slotedCheckLock3(xLockStates)))
        usedCost += lockCostUsed(xLockStates)

        const applyLock = giveLocks(xLockStates)        
        xSlots = applyLock(xSlots)

        xAbilitiyProbs = updateAbilityAfterDraw(xSlots)
        const applyDrawAbility = giveDrawAbilities(xAbilitiyProbs)
        xSlots = applyDrawAbility(xSlots)
        usedCost += drawCostUsed(xSlots)   
   
        // console.log(xSlots)    
        // console.log('usedCost', usedCost)
        if(usedCost > 9999) {
            usedCost = NaN
            break
        }
    }

    return usedCost
}


/***************************************************************************************************************************************************************
 *                                                                          Operation                                                                          *
 ***************************************************************************************************************************************************************/

const results1 = []
const results2 = []
const results3 = []
const results4 = []
for(let i=0;i<1000;i++) {
    results1.push(noLockRun(drawSlots))
    results2.push(hardestFirstLockRun(drawSlots))
    results3.push(greedyLockRun(drawSlots))   
}

const calAverage = (numbers) => numbers.reduce((sum, val) => sum + val, 0) / numbers.length
console.log("Average - NoLock:", calAverage(results1));
console.log("Average - HardestFirst:", calAverage(results2));
console.log("Average - Greedy:", calAverage(results3));





